// The demo archive ("The Cutting Room Floor") crosses the publication boundary here.
//
//   source of truth   Tracks.json, exactly as the owner keeps it. Never edited by this code.
//   curation          curation.json beside it: approvals, tidied titles, shelf and session decisions.
//   output            data/cutting-room.json and media/demos/<hash>.m4a, from an allowlist of fields.
//
// File names, master paths, source folders, loudness figures and working notes stay on the private side.
// A recording is public only when the curation file approves it; a preview can show the rest "as if".
import { execFileSync } from 'child_process'
import { createHash } from 'crypto'
import fs from 'fs'
import path from 'path'
import { testTone } from '../media/derive'

type Doc = Record<string, any>
export interface DemoTrack {
  id: string; title: string; song: string; category: string; release: string; session: string
  date: string; dateSource: string; kind: string; suggested: boolean; closeMatch: string; review: boolean
  seconds: number; web: string; master?: string; fixture?: boolean
}
export interface Curation {
  /** "all", or the IDs of recordings the owner has cleared for the public. Nothing is public without this. */
  approved?: 'all' | string[]
  /** IDs that never leave, whatever else is approved. */
  withheld?: string[]
  /** Recordings made before this month are filed under "before the band". */
  bandStart?: string
  /** Sessions gathered into the eras the outtakes are shelved by, in shelf order. */
  eras?: { key: string; label: string; sessions: string[] }[]
  /** Sessions that are shown as a small tag on the row; `provisional` marks an uncertain filing. */
  sessionTags?: Record<string, { label: string; provisional?: boolean }>
  /** Per song, keyed by the `song` value in Tracks.json. */
  songs?: Record<string, { title?: string; release?: string; /** false: a different song that shares a title with one in the archive, so no lyrics link */ work?: false; tracks?: number[]; era?: string; provisional?: boolean; order?: string[]; sameAs?: string; /** the take a shelf plays for this song */ lead?: string }>
  /** Per recording, keyed by ID. */
  recordings?: Record<string, { label?: string; kind?: Kind; provisional?: boolean; primary?: boolean; note?: string; /** file this recording under another song value */ song?: string }>
  /** Words in brackets or after the song name, and what to print instead. Keys are lower case. */
  vocabulary?: Record<string, string>
}
export type Kind = 'demo' | 'sketch' | 'alternate' | 'section' | 'remix' | 'export'
export interface Source { dir: string; fixture: boolean }
export interface Flag { id: string; song: string; what: string }
export interface CuttingRoom { json: Doc | null; media: { from: string; to: string }[]; held: { id: string; reason: string }[]; flags: Flag[]; fixtures: number }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SMALL = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'as', 'at', 'to', 'for', 'and', 'or', 'with', 'is'])
const VOCAB: Record<string, string> = {
  full: 'Full demo', 'full mix': 'Full mix', '1st mix': 'First mix', 'with bass': 'With bass', 'early version': 'Early version',
  'chorus rough': 'Chorus, rough', 'ending idea': 'Ending idea', 'no outro': 'No outro', rough: 'Rough', mix: 'Mix', mp3: 'MP3 copy',
  '24b': '24-bit export', outro: 'Outro', bridge: 'Bridge', intro: 'Intro', demo: 'Demo', 'archive remix': 'Archive remix'
}

/** Letters and digits only, so "Tone Ladder" finds "Toneladder" and commas and brackets do not matter. */
export const matchKey = (s: string) => s.toLowerCase().replace(/\((ft|feat)\.?[^)]*\)/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '')
export const slugOf = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'

/** Tidy a working title for print: small words down, stray capitals left alone, typographic apostrophes. */
export function tidy(s: string): string {
  const words = s.trim().replace(/\s+/g, ' ').split(' ')
  const shouting = s === s.toUpperCase() && /[A-Z]/.test(s)
  return words.map((w, i) => (!shouting && i > 0 && i < words.length - 1 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w)).join(' ').replace(/(\w)'(\w)/g, '$1’$2')
}
const sentence = (s: string) => { const t = s.trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1) }
const capital = (s: string) => s.trim().replace(/^./, (c) => c.toUpperCase())
const curly = (s: string) => s.replace(/(\w)'(\w)/g, '$1’$2')

function phrase(raw: string, vocab: Record<string, string>): string {
  const k = raw.trim().toLowerCase()
  if (vocab[k]) return vocab[k]
  let m: RegExpMatchArray | null
  if ((m = k.match(/^v(\d+)$/))) return `Version ${m[1]}`
  if ((m = k.match(/^demo (\d+)$/))) return `Demo ${m[1]}`
  if ((m = k.match(/^24b[ _](\d+)$/))) return `24-bit export ${m[1]}`
  if (/^(19|20)\d\d$/.test(k)) return `${k} recording`
  if (/^\d+$/.test(k)) return `No. ${k}`
  if ((m = k.match(/^(.+) mix$/))) return `${tidy(raw.trim().slice(0, m[1].length))} mix`
  if (/^[a-z]{2,3}$/.test(k) && raw.trim() === raw.trim().toUpperCase()) return `${raw.trim()} demo` // initials on the tape box, printed as found
  return sentence(raw)
}

/** What to call one recording of a song, from its working title. Nothing is invented: unknown labels are quoted as found. */
export function versionLabel(t: DemoTrack, songName: string, vocab: Record<string, string>, kind: Kind): string {
  const base = kind === 'section' ? 'Section' : kind === 'sketch' ? 'Sketch' : kind === 'remix' ? 'Archive remix' : kind === 'alternate' ? 'Alternate version' : 'Demo'
  if (kind === 'remix') return base
  const bracket = [...t.title.matchAll(/\(([^)]+)\)/g)].map((m) => m[1])
  const outside = t.title.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
  const ko = matchKey(outside), ks = matchKey(songName), kt = matchKey(t.song)
  const stem = [ks, kt].find((k) => k && ko.startsWith(k))
  if (stem === undefined) return `“${tidy(t.title)}”` // a working title of its own
  // what is left once the song's name is taken off the front
  let rest = outside, eaten = 0
  for (let i = 0; i < outside.length && eaten < stem.length; i++) { if (/[a-z0-9]/i.test(outside[i])) eaten++; rest = outside.slice(i + 1) }
  rest = rest.replace(/^[\s,!?.:-]+/, '').trim()
  const parts: string[] = []
  if (/^\d+$/.test(rest)) return `“${tidy(outside.replace(/(\D)(\d+)$/, (_, a, n) => `${a.trimEnd()} ${n}`))}”` // a bare number could be a take or a title: quote it
  if (rest) parts.push(phrase(rest, vocab))
  for (const b of bracket) parts.push(parts.length ? phrase(b, vocab).toLowerCase() : phrase(b, vocab))
  return parts.length ? parts.join(', ') : base
}

export function kindOf(t: DemoTrack, sketchUnder = 60): Kind {
  if (!t.suggested) return 'export'
  if (/remix/i.test(t.kind)) return 'remix'
  if (/section/i.test(t.kind)) return 'section'
  if (/version/i.test(t.kind) && !/status/i.test(t.kind)) return 'alternate'
  return t.seconds < sketchUnder ? 'sketch' : 'demo'
}

function dateOf(t: DemoTrack) {
  const [basisRaw, noteRaw] = t.dateSource.split('•').map((s) => s.trim())
  const basis = /artist/i.test(basisRaw) ? 'band' : /stems/i.test(basisRaw) ? 'stems' : /filename/i.test(basisRaw) ? 'filename' : 'file'
  const [y, m] = t.date.split('-')
  // a file's own timestamp is good to the month at best
  const text = m ? `${MONTHS[+m - 1]} ${y}` : y
  const note = noteRaw && !/verify|^month$/i.test(noteRaw) ? capital(noteRaw) : null
  return { value: m ? `${y}-${m}` : y, text, basis, note, sort: t.date }
}

const sha = (file: string) => createHash('sha256').update(fs.readFileSync(file)).digest('hex')

/** The shape of a recording's loudness over time: `n` values from 0 to 100, scaled to its own loudest stretch so dense mixes still show their form. */
function outlineOf(file: string, n: number): number[] {
  const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '4000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 })
  const s = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 2)), size = Math.max(1, Math.floor(s.length / n)), rms: number[] = []
  for (let i = 0; i < n; i++) { let sum = 0, c = 0; for (let j = i * size; j < Math.min(s.length, (i + 1) * size); j++) { sum += s[j] * s[j]; c++ } rms.push(c ? Math.sqrt(sum / c) : 0) }
  const sorted = [...rms].sort((a, b) => a - b), top = sorted[Math.floor(sorted.length * 0.97)] || 1, floor = sorted[Math.floor(sorted.length * 0.05)] * 0.5
  return rms.map((v) => Math.max(0, Math.min(100, Math.round(((v - floor) / Math.max(1, top - floor)) * 100))))
}

/** A listening copy with every tag removed and its index at the front, so a browser can start and seek without the whole file. */
function listeningCopy(src: string, cacheDir: string): { file: string; hash: string; peaks: number[] } {
  const hash = sha(src).slice(0, 20), file = path.join(cacheDir, `${hash}.m4a`), side = path.join(cacheDir, `${hash}.json`)
  fs.mkdirSync(cacheDir, { recursive: true })
  if (!fs.existsSync(file)) {
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vn', '-map_metadata', '-1', '-map_chapters', '-1', '-fflags', '+bitexact', '-c:a', 'copy', '-movflags', '+faststart', `${file}.part.m4a`], { stdio: ['ignore', 'ignore', 'pipe'] })
    fs.renameSync(`${file}.part.m4a`, file)
  }
  if (!fs.existsSync(side)) fs.writeFileSync(side, JSON.stringify(outlineOf(file, 72)))
  return { file, hash, peaks: JSON.parse(fs.readFileSync(side, 'utf8')) as number[] }
}

/** Test tones for the development fixture set, made on first use. Not music by anyone. */
function fixtureAudio(dir: string, tracks: DemoTrack[]) {
  for (const [i, t] of tracks.entries()) {
    const out = path.join(dir, t.web)
    if (fs.existsSync(out)) continue
    fs.mkdirSync(path.dirname(out), { recursive: true })
    const wav = `${out}.wav`
    testTone(wav, 180 + i * 23, Math.max(2, Math.round(t.seconds)), 3 + (i % 4))
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '96k', out], { stdio: ['ignore', 'ignore', 'pipe'] })
    fs.rmSync(wav)
  }
}

export function readSource(s: Source): { tracks: DemoTrack[]; curation: Curation } | null {
  const file = [path.join(s.dir, 'meta', 'Tracks.json'), path.join(s.dir, 'Tracks.json')].find((f) => fs.existsSync(f))
  if (!file) return null
  const tracks = (JSON.parse(fs.readFileSync(file, 'utf8')) as DemoTrack[]).map((t) => ({ ...t, fixture: s.fixture }))
  const cur = path.join(s.dir, 'curation.json')
  return { tracks, curation: fs.existsSync(cur) ? (JSON.parse(fs.readFileSync(cur, 'utf8')) as Curation) : {} }
}

export interface BuildOptions {
  sources: Source[]; mode: 'preview' | 'production'; asIfApproved?: boolean
  /** Every release, track and song in the archive, public or not: used for order and spelling only. */
  known: { releases: Doc[]; tracks: Doc[]; works: Doc[]; recordings: Doc[] }
  /** The records already admitted to this snapshot: links and pictures point only at these. */
  shown: Record<string, Doc[]>
  /** Where fixture tones and tidied listening copies are kept between runs. */
  cacheDir: string
}

export function buildCuttingRoom(o: BuildOptions): CuttingRoom {
  const held: CuttingRoom['held'] = [], flags: Flag[] = []
  // the real collection if any of it may be shown; otherwise, in a preview only, the fixture set
  let chosen: { src: Source; tracks: DemoTrack[]; curation: Curation } | null = null
  for (const src of o.sources) {
    const read = readSource(src); if (!read) continue
    if (src.fixture && o.mode === 'production') continue
    const ok = new Set(read.curation.approved === 'all' ? read.tracks.map((t) => t.id) : read.curation.approved ?? [])
    const never = new Set(read.curation.withheld ?? [])
    const tracks = read.tracks.filter((t) => {
      if (never.has(t.id)) { held.push({ id: t.id, reason: 'withheld by the owner' }); return false }
      if (src.fixture || ok.has(t.id) || (o.asIfApproved && o.mode === 'preview')) return true
      held.push({ id: t.id, reason: 'not yet approved for the public' }); return false
    })
    if (tracks.length) { chosen = { src, tracks, curation: read.curation }; break }
  }
  if (!chosen) return { json: null, media: [], held, flags, fixtures: 0 }
  const { src, tracks, curation: cur } = chosen
  if (src.fixture) fixtureAudio(path.join(o.cacheDir, 'fixture-audio'), tracks)
  const audioRoot = src.fixture ? path.join(o.cacheDir, 'fixture-audio') : src.dir
  const vocab = { ...VOCAB, ...(cur.vocabulary ?? {}) }
  const bandStart = cur.bandStart ?? '0000'

  // ---- official records: order and spelling from the archive, links only to what this snapshot shows ----
  const shownUid = new Set(Object.values(o.shown).flat().map((r) => r.uid))
  const rel = o.known.releases.filter((r) => !!r.fixture === src.fixture)
  const relByKey = new Map(rel.map((r) => [matchKey(r.title), r]))
  const tracksOf = (r: Doc) => o.known.tracks.filter((t) => (typeof t.release === 'object' ? t.release?.id : t.release) === r.id && t.state !== 'hidden' && t.state !== 'withdrawn').sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  const shownRel = (r: Doc) => (o.shown['releases'] ?? []).find((x) => x.uid === r.uid)

  // ---- group recordings into songs ----
  const groups = new Map<string, DemoTrack[]>()
  for (const t of tracks) {
    const own = cur.recordings?.[t.id]?.song ?? t.song
    const key = cur.songs?.[own]?.sameAs ?? own
    groups.set(key, [...(groups.get(key) ?? []), t])
  }
  const eraOfSession = (s: string) => cur.eras?.find((e) => e.sessions.includes(s)) ?? null
  const media: CuttingRoom['media'] = [], songs: Doc[] = [], usedSlugs = new Set<string>(['records', 'outtakes', 'before-viruette', 'find'])
  const cache = path.join(o.cacheDir, src.fixture ? 'fixture-copies' : 'copies')

  for (const [key, list] of groups) {
    const c = cur.songs?.[key] ?? {}
    const releaseName = c.release ?? list.map((t) => t.release).find((r) => r) ?? ''
    const release = releaseName ? relByKey.get(matchKey(releaseName)) ?? null : null
    if (releaseName && !release) flags.push({ id: list[0].id, song: key, what: `names the release "${releaseName}", which is not in the archive` })
    // find the song on that record: exact title first, then "Title I / II" style parts
    let official: Doc[] = []
    if (release) {
      const tl = tracksOf(release), k = matchKey(c.title ?? key)
      official = c.tracks ? tl.filter((t) => c.tracks!.includes(t.position)) : tl.filter((t) => matchKey(t.displayTitle ?? '') === k)
      if (!official.length) official = tl.filter((t) => { const tk = matchKey(t.displayTitle ?? ''); return tk.startsWith(k) && /^(i{1,3}|iv|v|\d)$/.test(tk.slice(k.length)) })
      if (!official.length) flags.push({ id: list[0].id, song: key, what: `is filed under "${release.title}" but no track of that name is on its track list` })
    }
    const work = c.work === false ? undefined : o.known.works.find((w) => !!w.fixture === src.fixture && matchKey(w.title ?? '') === matchKey(c.title ?? key))
    const title = c.title ?? (official.length === 1 ? String(official[0].displayTitle).replace(/\s*\((ft|feat)\.?[^)]*\)/i, '') : work?.title ?? tidy(key.replace(/\s*\([^)]*\)\s*$/, '')))
    const printed = curly(title)
    let slug = slugOf(title); for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugOf(title)}-${n}`
    usedSlugs.add(slug)

    const order = c.order ?? []
    const versions = list.map((t) => {
      const rc = cur.recordings?.[t.id] ?? {}
      const kind = rc.kind ?? (rc.primary === false ? 'export' : kindOf(t))
      const d = dateOf(t)
      const before = /^pre/i.test(t.category) || (d.value < bandStart && !/remix/i.test(t.kind))
      if (/^pre/i.test(t.category) !== (d.value < bandStart)) flags.push({ id: t.id, song: key, what: `is ${/^pre/i.test(t.category) ? 'filed before the band but dated' : 'dated before the band but filed'} ${d.text}` })
      const copy = listeningCopy(path.join(audioRoot, t.web), cache)
      const to = `media/demos/${copy.hash}.m4a`
      media.push({ from: copy.file, to })
      const tag = cur.sessionTags?.[t.session] ?? null
      if (t.review && rc.provisional !== false) flags.push({ id: t.id, song: key, what: `“${t.title}” is linked to this song on the strength of its title only` })
      if (/status/i.test(t.kind) && !c.release) flags.push({ id: t.id, song: key, what: 'release status still to be checked' })
      return {
        id: t.id, slug: t.id.toLowerCase(), label: curly(rc.label ?? versionLabel(t, title, vocab, kind)), kind, before,
        date: d.value, dateText: d.text, basis: d.basis, dateNote: d.note, sort: d.sort, durationS: Math.round(t.seconds * 100) / 100, url: to, peaks: copy.peaks,
        primary: kind !== 'export' && rc.primary !== false, near: t.closeMatch ? t.closeMatch.split(',').map((s) => s.trim()).filter(Boolean) : [],
        provisional: !!(rc.provisional ?? t.review), sessionTag: tag?.label ?? null, note: rc.note ?? null, session: t.session, ...(t.fixture ? { fixture: true } : {})
      }
    }).sort((a, b) => { const ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.sort.localeCompare(b.sort) || a.id.localeCompare(b.id) })
    // near-identical exports name only relatives that are themselves on show
    const ids = new Set(tracks.map((t) => t.id)); for (const v of versions) v.near = v.near.filter((n) => ids.has(n))

    const mine = versions.filter((v) => !v.before)
    const shelf = release ? 'records' : mine.length ? 'outtakes' : 'before'
    // an outtake is shelved by the session of its earliest recording made as the band
    const first = (mine.length ? mine : versions).filter((v) => v.primary)[0] ?? versions[0]
    const eraDef = c.era ? cur.eras?.find((e) => e.key === c.era) ?? null : eraOfSession(first.session)
    const era = shelf === 'outtakes' ? (eraDef ? { key: eraDef.key, label: eraDef.label } : { key: `other-${slugOf(first.session)}`, label: tidy(first.session) }) : null
    const provisional = !!(c.provisional ?? (shelf === 'outtakes' && (!eraDef || versions.some((v) => cur.sessionTags?.[v.session]?.provisional))))
    if (shelf === 'outtakes' && !eraDef) flags.push({ id: first.id, song: key, what: `session "${first.session}" has no era of its own yet` })
    const sr = release ? shownRel(release) : null
    // the take a shelf plays for this song: the longest full recording, unless the curation names one
    const leadOf = (pool: typeof versions) => { const full = pool.filter((v) => v.primary && (v.kind === 'demo' || v.kind === 'alternate')), from = full.length ? full : pool.filter((v) => v.primary).length ? pool.filter((v) => v.primary) : pool; return [...from].sort((a, b) => b.durationS - a.durationS)[0]?.id ?? null }
    const lead = c.lead && versions.some((v) => v.id === c.lead) ? c.lead : leadOf(mine.length ? mine : versions)
    const early = versions.filter((v) => v.before)
    const finished = official.map((t) => (typeof t.recording === 'object' ? t.recording?.id : t.recording)).map((id) => o.known.recordings.find((r) => r.id === id)).find((r) => r && shownUid.has(r.uid))
    const shownWork = work && (o.shown['works'] ?? []).find((w) => w.uid === work.uid)
    const hasWords = shownWork && (o.shown['lyric-versions'] ?? []).some((l) => l.work?.uid === work!.uid && l.body)
    songs.push({
      slug, title: printed, shelf, release: release ? slugOf(release.title) : null, trackNos: official.map((t) => t.position as number),
      finished: finished ? `/recordings/${finished.uid}` : sr ? `/releases/${sr.slug}` : null, words: hasWords ? `/songs/${shownWork!.slug}` : null,
      era: era?.key ?? null, provisional, lead, leadBefore: early.length ? leadOf(early) : null, years: [...new Set(versions.map((v) => v.date.slice(0, 4)))].sort(),
      versions: versions.map(({ sort: _s, session: _n, ...v }) => v), ...(src.fixture ? { fixture: true } : {})
    })
  }

  // ---- the shelves ----
  const usedReleases = rel.filter((r) => songs.some((s) => s.release === slugOf(r.title)))
    .sort((a, b) => Number(a.releaseType === 'single') - Number(b.releaseType === 'single') || String(b.issued?.value ?? '').localeCompare(String(a.issued?.value ?? '')))
  const releases = usedReleases.map((r) => {
    const sr = shownRel(r), art = sr?.artwork ? (o.shown['photos'] ?? []).find((p) => p.uid === sr.artwork.uid)?.image : null
    return { key: slugOf(r.title), title: r.title as string, single: r.releaseType === 'single', year: String(r.issued?.value ?? '').slice(0, 4) || null, href: sr ? `/releases/${sr.slug}` : null,
      art: art ? { url: (art.thumb ?? art).url as string, width: (art.thumb ?? art).width as number, height: (art.thumb ?? art).height as number } : null }
  })
  const eraKeys = [...new Set(songs.filter((s) => s.era).map((s) => s.era as string))]
  const eras = eraKeys.map((k) => {
    const def = cur.eras?.find((e) => e.key === k), inEra = songs.filter((s) => s.era === k)
    const ys = inEra.flatMap((s) => (s.versions as Doc[]).filter((v) => !v.before).map((v) => v.date.slice(0, 4))).sort()
    return { key: k, label: def?.label ?? tidy(k.replace(/^other-/, '').replace(/-/g, ' ')), from: ys[0] ?? null, to: ys[ys.length - 1] ?? null, order: def ? cur.eras!.indexOf(def) : 900, provisional: !def }
  }).sort((a, b) => a.order - b.order || String(a.from).localeCompare(String(b.from))).map(({ order: _o, ...e }) => e)

  const count = songs.reduce((n, s) => n + s.versions.length, 0)
  return {
    json: { meta: { recordings: count, songs: songs.length, fixture: src.fixture }, releases, eras, songs },
    media, held, flags, fixtures: src.fixture ? count : 0
  }
}

/** Strings that must never appear in what is published: private file names and paths from the source of truth. */
export function privateStrings(sources: Source[]): string[] {
  const out: string[] = []
  for (const s of sources) {
    const read = readSource(s); if (!read || s.fixture) continue
    for (const t of read.tracks) { out.push(t.web); if (t.master) out.push(t.master); out.push(path.basename(t.web)) }
  }
  return out
}
