// The publication boundary. Everything public is made here, from an allowlist, and nothing else leaves.
//
//   visible   = the record's own state says so, now
//   permitted = a grant positively allows this exact use of this exact file revision, now
//   projected = only the fields named in the record type's publicFields, with links only to other visible records
//
// The public site is built from the folder this writes and never talks to the archive.
import { createHash } from 'crypto'
import fs from 'fs'
import os from 'os'
import path from 'path'
import type { Field, Payload } from 'payload'
import { fileURLToPath } from 'url'
import { displayCopy } from '../media/derive'
import { buildCuttingRoom, privateStrings, type Source } from './cuttingRoom'
import { PRIVATE_DIR } from '../schema/entities'
import { FIXTURE_LABEL } from '../schema/shared'

type Doc = Record<string, any>
const here = path.dirname(fileURLToPath(import.meta.url))
export type Mode = 'preview' | 'production'
export interface Options { mode: Mode; outDir: string; now?: Date; asIfApproved?: boolean; /** Preview only: leave every development fixture out, to see the real material alone. */ realOnly?: boolean; lockDir?: string; /** The demo archive: Tracks.json, curation.json and the Web folder. */ demoDir?: string }
export interface Rejection { kind: string; uid: string; reason: string }
export interface Result { snapshotId: string; mode: Mode; eligible: number; rejected: Rejection[]; outputHash: string; outDir: string; files: number; fixtures: number; demos: { recordings: number; songs: number; held: number; flags: { id: string; song: string; what: string }[] } }

const ALWAYS = new Set(['roles']) // plain vocabulary
const NEVER = new Set(['claims', 'grants', 'assets', 'renditions', 'release-log', 'import-batches', 'users'])
const EXT: Record<string, string> = { 'audio/mpeg': 'mp3', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'text/vtt': 'vtt' }
const LEAK = /CANARY-[A-Z0-9-]+/g

const key = (kind: string, id: unknown) => `${kind}:${id}`
const refOf = (v: any, fallback?: string): string | null =>
  v == null ? null : typeof v === 'object' ? (v.relationTo ? key(v.relationTo, typeof v.value === 'object' ? v.value?.id : v.value) : fallback ? key(fallback, v.id) : null) : fallback ? key(fallback, v) : null

function flat(fields: Field[]): Field[] {
  const out: Field[] = []
  for (const f of fields as any[]) {
    if (f.type === 'tabs') for (const t of f.tabs) out.push(...flat(t.fields))
    else if ('name' in f && f.name) out.push(f)
    else if (Array.isArray(f.fields)) out.push(...flat(f.fields))
  }
  return out
}

export async function buildSnapshot(payload: Payload, o: Options): Promise<Result> {
  const now = o.now ?? new Date()
  const lock = path.join(o.lockDir ?? path.resolve(PRIVATE_DIR, '..'), 'publish.lock')
  fs.mkdirSync(path.dirname(lock), { recursive: true })
  let fd: number
  try { fd = fs.openSync(lock, 'wx') } catch { throw new Error(`Another publication is running (${lock}). Nothing was changed.`) }
  try {
    fs.writeSync(fd, `${process.pid} ${now.toISOString()}\n`)
    return await run(payload, o, now)
  } finally { fs.closeSync(fd); fs.rmSync(lock, { force: true }) }
}

async function run(payload: Payload, o: Options, now: Date): Promise<Result> {
  const cols = payload.collections as unknown as Record<string, { config: any }>
  const kinds = Object.keys(cols).filter((k) => cols[k].config.custom?.prefix)
  const all = new Map<string, Doc>(), byKind: Record<string, Doc[]> = {}
  for (const kind of kinds) {
    const { docs } = await payload.find({ collection: kind as never, depth: 0, pagination: false, overrideAccess: true })
    byKind[kind] = docs as Doc[]
    for (const d of docs as Doc[]) all.set(key(kind, d.id), d)
  }
  const cfg = (kind: string) => cols[kind].config
  const rejected: Rejection[] = []
  const reject = (kind: string, d: Doc, reason: string) => { rejected.push({ kind, uid: d.uid, reason }) }

  // ---- 1. visibility, from each record's own state --------------------------------------------
  const noFixtures = o.mode === 'production' || !!o.realOnly
  const live = (d: Doc) => {
    if (o.realOnly && d.fixture) return false
    const up = d.state === 'public' || (d.state === 'scheduled' && d.publishAt && new Date(d.publishAt) <= now) || (o.asIfApproved && o.mode === 'preview' && ['review', 'cleared'].includes(d.state))
    return !!up && !(d.hideAt && new Date(d.hideAt) <= now)
  }
  const vis = new Map<string, boolean>()
  const visible = (k: string | null): boolean => {
    if (!k) return false
    if (vis.has(k)) return vis.get(k)!
    const d = all.get(k), kind = k.slice(0, k.indexOf(':'))
    let v = false
    if (d && !NEVER.has(kind) && !(o.realOnly && d.fixture)) {
      const follows = cfg(kind).custom?.follows as string | undefined
      if (ALWAYS.has(kind)) v = true
      else if (follows && follows !== '-') {
        vis.set(k, false) // guard against a loop
        const parentField = flat(cfg(kind).fields).find((f: any) => f.name === follows) as any
        v = !['hidden', 'withdrawn'].includes(d.state) && visible(refOf(d[follows], typeof parentField?.relationTo === 'string' ? parentField.relationTo : undefined))
      } else v = live(d)
    }
    vis.set(k, v)
    return v
  }

  // ---- 2. grants: default is no ----------------------------------------------------------------
  const grants = (byKind['grants'] ?? []).filter((g) => !(noFixtures && g.fixture))
  const permitted = (kind: string, d: Doc, use: string, fileRevision?: number): boolean => {
    const mine = grants.filter((g) => refOf(g.subject) === key(kind, d.id) && g.use === use && (!g.startsAt || new Date(g.startsAt) <= now))
    const at = (g: Doc) => new Date(g.reviewDate ?? g.updatedAt).getTime()
    // a private what-if preview may count permissions that are still being asked for; a release never does
    const ok = o.asIfApproved && o.mode === 'preview' ? ['allowed', 'pending'] : ['allowed']
    const yes = mine.filter((g) => ok.includes(g.decision) && (!g.expiresAt || new Date(g.expiresAt) > now) && (g.subjectFileRevision == null || fileRevision == null || g.subjectFileRevision === fileRevision))
    if (!yes.length) return false
    const lastYes = Math.max(...yes.map(at))
    return !mine.some((g) => ['refused', 'withdrawn'].includes(g.decision) && at(g) >= lastYes) // the latest refusal wins
  }

  // ---- 3. approved copies of files -------------------------------------------------------------
  const media: { from: string; to: string }[] = []
  const copyOf = (renditionId: unknown, purpose: string, folder: string): Doc | null => {
    const r = all.get(key('renditions', typeof renditionId === 'object' ? (renditionId as Doc)?.id : renditionId))
    if (!r || r.purpose !== purpose || r.approvalState !== 'approved' || !r.metadataStripped || !r.filename || !r.sha256) return null
    if (noFixtures && r.fixture) return null
    const ext = EXT[r.sniffedMime]
    if (!ext) return null
    const to = `media/${folder}/${r.sha256.slice(0, 20)}.${ext}`
    media.push({ from: path.join(PRIVATE_DIR, 'renditions', r.filename), to })
    return { url: to, bytes: r.byteCount, sha256: r.sha256, mime: r.sniffedMime, width: r.width ?? undefined, height: r.height ?? undefined, durationS: r.durationS ?? undefined, peaks: r.peaks ?? undefined, credit: r.credit ?? undefined, fileRevision: r.fileRevision }
  }

  // Some kinds are only worth showing with their file. Decide that before anything links to them.
  const photoImage = new Map<string, Doc>(), THUMB = 480, thumbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thumbs-'))
  for (const p of byKind['photos'] ?? []) {
    const k = key('photos', p.id)
    if (!visible(k)) continue
    const r = all.get(key('renditions', p.display))
    const img = copyOf(p.display, 'display', 'img')
    if (!img) { vis.set(k, false); reject('photos', p, 'no approved, metadata-stripped display copy'); continue }
    if (!permitted('photos', p, 'display', r?.fileRevision)) { vis.set(k, false); reject('photos', p, 'no display grant'); media.pop(); continue }
    // a small copy for lists and cards, made from the approved display copy (so it carries no metadata either)
    if (img.width && img.height && Math.max(img.width, img.height) > THUMB) {
      const f = THUMB / Math.max(img.width, img.height), small = path.join(thumbDir, `${img.sha256.slice(0, 20)}-${THUMB}.jpg`)
      displayCopy(media[media.length - 1].from, small, THUMB)
      img.thumb = { url: `media/img/${img.sha256.slice(0, 20)}-${THUMB}.jpg`, width: Math.round(img.width * f), height: Math.round(img.height * f) }
      media.push({ from: small, to: img.thumb.url })
    }
    photoImage.set(k, img)
  }
  for (const c of byKind['cue-pairs'] ?? []) {
    const k = key('cue-pairs', c.id)
    if (visible(k) && !permitted('cue-pairs', c, 'compare')) { vis.set(k, false); reject('cue-pairs', c, 'no compare grant') }
  }
  for (const n of byKind['notes'] ?? []) {
    const k = key('notes', n.id)
    if (visible(k) && !permitted('notes', n, 'display')) { vis.set(k, false); reject('notes', n, 'no display grant for these words') }
  }

  // ---- 4. projection through the allowlist ------------------------------------------------------
  const title = (kind: string, d: Doc) => d[cfg(kind).admin?.useAsTitle as string] ?? d.uid
  const link = (k: string | null) => {
    if (!k || !visible(k)) return null
    const kind = k.slice(0, k.indexOf(':')), d = all.get(k)!
    return { kind, uid: d.uid, slug: d.slug ?? null, title: String(title(kind, d)) }
  }
  const project = (fields: Field[], src: Doc, allow: string[] | null): Doc => {
    const out: Doc = {}
    for (const f of flat(fields) as any[]) {
      if (allow && !allow.includes(f.name)) continue
      if (f.custom?.private) continue
      const v = src?.[f.name]
      if (v == null || v === '') continue
      if (f.type === 'relationship' || f.type === 'upload') {
        const one = (x: any) => link(refOf(x, typeof f.relationTo === 'string' ? f.relationTo : undefined))
        out[f.name] = f.hasMany ? (v as any[]).map(one).filter(Boolean) : one(v)
        if (out[f.name] == null) delete out[f.name]
      } else if (f.type === 'group') out[f.name] = project(f.fields, v, null)
      else if (f.type === 'array') out[f.name] = (v as Doc[]).map((r) => project(f.fields, r, null))
      else if (f.type === 'join') continue
      else out[f.name] = v
    }
    return out
  }

  const records: Record<string, Doc[]> = {}
  let fixtures = 0
  for (const kind of kinds) {
    if (NEVER.has(kind)) continue
    for (const d of byKind[kind]) {
      const k = key(kind, d.id)
      if (!visible(k)) { if (!vis.get(k) && live(d) === false && !rejected.some((r) => r.uid === d.uid)) reject(kind, d, d.hideAt && new Date(d.hideAt) <= now ? 'came down at its hide time' : d.state === 'scheduled' ? 'scheduled for later' : `state is ${d.state}`); continue }
      // "kind" always names the collection; a record's own kind field (review, setlist, trail...) is published as "type"
      const { kind: type, ...own } = project(cfg(kind).fields, d, (cfg(kind).custom?.publicFields as string[]) ?? [])
      const p: Doc = { kind, uid: d.uid, slug: d.slug ?? null, ...(type == null ? {} : { type }), ...own }
      // a record that exists to join two things says nothing once one of them is not public
      const dangling = (flat(cfg(kind).fields) as any[]).find((f) => f.type === 'relationship' && f.required && d[f.name] != null && p[f.name] == null)
      if (dangling) { vis.set(k, false); reject(kind, d, `its ${dangling.name} is not public`); continue }
      const aliases = (d.aliases ?? []).filter((a: Doc) => a.publicOk).map((a: Doc) => ({ alias: a.alias, kind: a.kind }))
      if (aliases.length) p.aliases = aliases
      if (d.fixture) { p.fixture = true; fixtures++ }
      p.publishedAt = d.publishAt ?? d.updatedAt

      if (kind === 'photos') p.image = photoImage.get(k)
      if (kind === 'photos' && p.pressOk && !permitted('photos', d, 'press', p.image?.fileRevision)) p.pressOk = false
      if (kind === 'recordings') {
        const r = all.get(key('renditions', d.stream))
        const audio = copyOf(d.stream, 'stream', 'audio')
        if (audio && permitted('recordings', d, 'stream', r?.fileRevision)) { p.audio = audio; p.downloadOk = permitted('recordings', d, 'download', r?.fileRevision) }
        else { if (audio) media.pop(); p.audio = null }
      }
      if (kind === 'lyric-versions' && !permitted('lyric-versions', d, 'lyric')) { delete p.body; p.withheld = true }
      if (kind === 'press' && p.excerptIfApproved && !permitted('press', d, 'press')) delete p.excerptIfApproved
      if (kind === 'films') p.embedOk = permitted('films', d, 'embed')
      if (kind === 'sources' && !d.shareUrlOk) delete p.originalUrl
      ;(records[kind] ??= []).push(p)
    }
  }
  // a comparison needs both sides to be playable
  const playable = new Set((records['recordings'] ?? []).filter((r) => r.audio).map((r) => r.uid))
  const playableUid = (uid: string) => playable.has(uid)
  records['cue-pairs'] = (records['cue-pairs'] ?? []).filter((c) => playable.has(c.recordingA?.uid) && playable.has(c.recordingB?.uid))

  // ---- the front desk: published only when ticked, and only what is itself public ----------------
  const fd = (await payload.findGlobal({ slug: 'front-desk' as never, depth: 0, overrideAccess: true })) as Doc
  let desk: Doc | null = null
  if ((fd?.approved || (o.asIfApproved && o.mode === 'preview')) && !(o.realOnly && fd?.fixture)) {
    const featured = link(refOf(fd.featuredRecording, 'recordings'))
    desk = { featuredRecording: featured && playableUid(featured.uid) ? featured : null, homeAct: link(refOf(fd.homeAct, 'acts')), bookingContact: fd.bookingContact ?? null, pressContact: fd.pressContact ?? null, mailingListUrl: fd.mailingListUrl ?? null,
      bioShort: fd.bioShort ?? null, bioLong: fd.bioLong ?? null, liveClip: link(refOf(fd.liveClip, 'films')), links: (fd.links ?? []).map((l: Doc) => ({ label: l.label, url: l.url })), fixture: !!fd.fixture }
    if (fd.fixture) fixtures++
  }

  // ---- 5. refuse fixtures in a real release -----------------------------------------------------
  if (o.mode === 'production' && fixtures) {
    const list = [...Object.values(records).flat().filter((r) => r.fixture).map((r) => r.uid), ...(desk?.fixture ? ['front desk'] : [])].slice(0, 12).join(', ')
    throw new Error(`Refusing to release: ${fixtures} record(s) marked ${FIXTURE_LABEL} are public (${list}). Nothing was written.`)
  }

  // ---- 5b. the demo archive: its own source of truth, the same boundary ---------------------------
  const demoSources: Source[] = [
    { dir: o.demoDir ?? process.env.DEMO_ARCHIVE_DIR ?? path.resolve(PRIVATE_DIR, '..', 'demo-archive'), fixture: false },
    ...(o.realOnly ? [] : [{ dir: path.resolve(here, '../fixtures/demo-archive'), fixture: true }])
  ]
  const room = buildCuttingRoom({
    sources: demoSources, mode: o.mode, asIfApproved: o.asIfApproved, shown: records, cacheDir: path.resolve(PRIVATE_DIR, '..', 'demo-cache'),
    known: { releases: byKind['releases'] ?? [], tracks: byKind['tracks'] ?? [], works: byKind['works'] ?? [], recordings: byKind['recordings'] ?? [] }
  })
  fixtures += room.fixtures

  // ---- 6. write to a new folder, check it, then swap it into place -------------------------------
  const eligible = Object.values(records).reduce((n, a) => n + a.length, 0)
  const snapshotId = `snap_${now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`
  const tmp = `${o.outDir}.building`
  fs.rmSync(tmp, { recursive: true, force: true })
  fs.mkdirSync(path.join(tmp, 'data'), { recursive: true })
  const used = new Set<string>()
  const wanted = JSON.stringify(records)
  for (const m of media) {
    if (used.has(m.to) || !wanted.includes(m.to)) continue
    if (!fs.existsSync(m.from)) throw new Error(`An approved copy is missing from private storage: ${path.basename(m.from)}`)
    fs.mkdirSync(path.dirname(path.join(tmp, m.to)), { recursive: true })
    fs.copyFileSync(m.from, path.join(tmp, m.to))
    used.add(m.to)
  }
  const meta = { snapshotId, mode: o.mode, builtAt: now.toISOString(), fixtures, label: fixtures ? FIXTURE_LABEL : null, asIfApproved: !!o.asIfApproved && o.mode === 'preview' }
  fs.writeFileSync(path.join(tmp, 'data', 'archive.json'), JSON.stringify({ meta, desk, records }, null, 1))
  const roomText = JSON.stringify(room.json ?? { meta: { recordings: 0, songs: 0, fixture: false }, releases: [], eras: [], songs: [] })
  fs.writeFileSync(path.join(tmp, 'data', 'cutting-room.json'), roomText)
  for (const m of room.media) {
    if (!roomText.includes(m.to)) continue
    fs.mkdirSync(path.dirname(path.join(tmp, m.to)), { recursive: true })
    fs.copyFileSync(m.from, path.join(tmp, m.to))
  }

  // ---- 7. look for anything that should not be there ---------------------------------------------
  const text = fs.readFileSync(path.join(tmp, 'data', 'archive.json'), 'utf8')
  const leaks: string[] = [...new Set(text.match(LEAK) ?? [])]
  const shown = new Set(Object.values(records).flat().map((r) => r.uid))
  for (const [k, d] of all) {
    const kind = k.slice(0, k.indexOf(':'))
    if (!shown.has(d.uid) && d.uid && text.includes(d.uid)) leaks.push(`${d.uid} (not public, but referenced)`)
    for (const f of flat(cfg(kind).fields) as any[])
      if (f.custom?.private && typeof d[f.name] === 'string' && d[f.name].length >= 6 && text.includes(JSON.stringify(d[f.name]).slice(1, -1))) leaks.push(`${d.uid}.${f.name}`)
  }
  if (o.mode === 'production' && text.includes(FIXTURE_LABEL)) leaks.push(FIXTURE_LABEL)
  for (const s of privateStrings(demoSources)) if (roomText.includes(JSON.stringify(s).slice(1, -1))) leaks.push(`demo file name ${s.slice(0, 12)}…`)
  for (const h of room.held) if (new RegExp(`"id":"${h.id}"`).test(roomText)) leaks.push(`${h.id} (held back, but present)`)
  if (/\.flac|Masters\/|lufs|truePeak/i.test(roomText)) leaks.push('demo archive working data')
  if (leaks.length) { fs.rmSync(tmp, { recursive: true, force: true }); throw new Error(`Refusing to publish: private material found in the output: ${leaks.slice(0, 10).join('; ')}`) }

  const hash = createHash('sha256')
  const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])).sort()
  const files = walk(tmp)
  for (const f of files) { hash.update(path.relative(tmp, f)); hash.update(fs.readFileSync(f)) }
  const outputHash = hash.digest('hex')
  fs.rmSync(o.outDir, { recursive: true, force: true })
  fs.renameSync(tmp, o.outDir)

  const result: Result = { snapshotId, mode: o.mode, eligible, rejected, outputHash, outDir: o.outDir, files: files.length, fixtures, demos: { recordings: room.json?.meta.recordings ?? 0, songs: room.json?.meta.songs ?? 0, held: room.held.length, flags: room.flags } }
  // the receipt names what was held back, so it stays on the private side
  const receipts = path.resolve(PRIVATE_DIR, '..', 'receipts')
  fs.mkdirSync(receipts, { recursive: true })
  fs.writeFileSync(path.join(receipts, `${snapshotId}.json`), JSON.stringify({ ...result, builtAt: now.toISOString() }, null, 1))
  await payload.create({ collection: 'release-log' as never, overrideAccess: true, data: { snapshotId, action: o.mode === 'production' ? 'release' : 'preview', mode: o.mode, eligibleCount: eligible, rejectedCount: rejected.length, outputHash, verificationResult: 'no private material found', state: 'draft', detail: { files: files.length, fixtures } } as never })
  return result
}
