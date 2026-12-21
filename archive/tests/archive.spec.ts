// The promises the archive makes, checked against a throwaway copy with DEVELOPMENT FIXTURE data.
import { createClient } from '@libsql/client'
import fs from 'fs'
import os from 'os'
import path from 'path'
import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'

type Doc = Record<string, any>
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-test-'))
process.env.DATABASE_URL = `file:${path.join(root, 'archive.db')}`
process.env.ARCHIVE_PRIVATE_DIR = path.join(root, 'private')
process.env.PAYLOAD_SECRET = 'test-only-secret-not-used-anywhere-else'

let payload: Payload, fx: Doc
let buildSnapshot: typeof import('../src/publisher/snapshot').buildSnapshot
let csv: typeof import('../src/import/csv')
let bk: typeof import('../src/backup/backup')
let media: typeof import('../src/media/derive')
const out = path.join(root, 'snapshot')
const read = () => JSON.parse(fs.readFileSync(path.join(out, 'data', 'archive.json'), 'utf8')) as { meta: Doc; records: Record<string, Doc[]> }
const publish = async (extra: Doc = {}) => { await buildSnapshot(payload, { mode: 'preview', outDir: out, lockDir: root, ...extra }); return read() }
const mk = (collection: string, data: Doc, filePath?: string) => payload.create({ collection: collection as never, overrideAccess: true, data: { fixture: true, ...data } as never, ...(filePath ? { filePath } : {}) }) as Promise<Doc>
const everyFile = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? everyFile(path.join(dir, e.name)) : [path.join(dir, e.name)]))

beforeAll(async () => {
  const { getPayload } = await import('payload')
  payload = await getPayload({ config: (await import('../src/payload.config')).default })
  await payload.db.migrate({ migrations: (await import('../src/migrations')).migrations as never })
  ;({ buildSnapshot } = await import('../src/publisher/snapshot'))
  csv = await import('../src/import/csv'); bk = await import('../src/backup/backup'); media = await import('../src/media/derive')
  fx = await (await import('../src/fixtures/seed')).seedFixtures(payload)
})
afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

describe('records', () => {
  it('gives every record a permanent ID that cannot be edited', async () => {
    expect(fx.w1.uid).toMatch(/^wrk_[0-9a-z]{16}$/)
    const after = (await payload.update({ collection: 'works' as never, id: fx.w1.id, overrideAccess: true, data: { uid: 'wrk_somethingelse', keyText: 'A minor (checked)' } as never })) as Doc
    expect(after.uid).toBe(fx.w1.uid)
    expect(after.revision).toBe(fx.w1.revision + 1)
  })
  it('keeps the old address as an alias when a public record is renamed', async () => {
    const after = (await payload.update({ collection: 'venues' as never, id: fx.hall.id, overrideAccess: true, data: { slug: 'fixture-hall-upstairs' } as never })) as Doc
    expect(after.aliases.map((a: Doc) => a.alias)).toContain('fixture-hall')
  })
  it('refuses to schedule without a time', async () => {
    await expect(mk('notices', { title: 'Fixture notice with no time', state: 'scheduled' })).rejects.toThrow(/publication time/)
  })
  it('defaults new records to draft and new grants to no', async () => {
    const n = await mk('notices', { title: 'Fixture draft notice' })
    expect(n.state).toBe('draft')
    const g = await mk('grants', { subject: { relationTo: 'recordings', value: fx.early.id }, use: 'radio' })
    expect(g.decision).toBe('unknown')
  })
})

describe('file intake', () => {
  it('judges a file by its bytes, not its name', async () => {
    const fake = path.join(root, 'looks-like-audio.mp3'); fs.writeFileSync(fake, 'plain words in a file with a musical name')
    await expect(mk('assets', { label: 'Fixture impostor', kind: 'audio' }, fake)).rejects.toThrow(/Unrecognised file contents/)
    const png = path.join(root, 'card.png'), lie = path.join(root, 'card-renamed.jpg'); media.testCard(png, 'testsrc', '64x64'); fs.copyFileSync(png, lie)
    const kept = await mk('assets', { label: 'Fixture mislabelled', kind: 'image' }, lie) // a PNG that calls itself .jpg
    expect(kept.sniffedMime).toBe('image/png'); expect(kept.byteCount).toBe(fs.statSync(lie).size)
  })
  it('records a checksum and refuses the same bytes twice', async () => {
    const png = path.join(root, 'twice.png'); media.testCard(png, 'smptebars', '80x80')
    const first = await mk('assets', { label: 'Fixture original', kind: 'image' }, png)
    expect(first.sha256).toMatch(/^[0-9a-f]{64}$/); expect(first.fileRevision).toBe(1)
    await expect(mk('assets', { label: 'Fixture second copy', kind: 'image' }, png)).rejects.toThrow(new RegExp(`already stored as ${first.uid}`))
    const kept = await mk('assets', { label: 'Fixture deliberate copy', kind: 'image', allowDuplicate: true }, png)
    expect(kept.duplicateOf).toBe(first.uid)
  })
})

describe('the publication boundary', () => {
  let snap: ReturnType<typeof read>
  const titles = (kind: string) => (snap.records[kind] ?? []).map((r) => r.displayTitle ?? r.title ?? r.caption)
  beforeAll(async () => { snap = await publish() })

  it('publishes only records whose state says so, now', () => {
    const t = titles('recordings')
    expect(t).toContain('Fixture Song One')
    expect(t).toContain('Fixture take whose release time has passed')
    expect(t).not.toContain('Fixture take scheduled for later')
    expect(t).not.toContain('Fixture take that came down')
    expect(t.join()).not.toMatch(/never approved/)
  })
  it('plays a recording only with a current stream grant', () => {
    const by = Object.fromEntries(snap.records.recordings.map((r) => [r.displayTitle, r]))
    expect(by['Fixture Song One'].audio.url).toMatch(/^media\/audio\/[0-9a-f]{20}\.mp3$/)
    expect(by['Fixture take with an expired permission'].audio).toBeNull()
    expect(by['Fixture take with a withdrawn permission'].audio).toBeNull() // the later withdrawal wins
  })
  it('treats download as a separate permission from listening', () => {
    const by = Object.fromEntries(snap.records.recordings.map((r) => [r.displayTitle, r]))
    expect(by['Fixture Song One'].downloadOk).toBe(true)
    expect(by['Fixture Song One (early test tone)'].downloadOk).toBe(false)
  })
  it('publishes words only with permission for those words', () => {
    const by = Object.fromEntries(snap.records['lyric-versions'].map((r) => [r.versionLabel, r]))
    expect(by['As issued'].body).toContain('placeholder line')
    expect(by['Early draft (no permission)'].body).toBeUndefined()
    expect(snap.records.notes).toHaveLength(1)
    expect(snap.records.press[0].excerptIfApproved).toBeUndefined()
  })
  it('never copies a private field, a private file name or a private note', () => {
    const everything = everyFile(out).map((f) => (f.endsWith('.json') ? fs.readFileSync(f, 'utf8') : path.basename(f))).join('\n')
    expect(everything).not.toMatch(/CANARY/)
    for (const hiddenThing of [fx.draftTake, fx.later, fx.takenDown, fx.excluded, fx.noGrant]) expect(everything).not.toContain(hiddenThing.uid)
    expect(everything).not.toMatch(/workingTitle|privateNotes|contactPrivate|originalName|grantor|privateLocator|decisionNote/)
  })
  it('copies out only approved files, under names that say nothing', () => {
    const files = everyFile(path.join(out, 'media')).map((f) => path.relative(out, f))
    expect(files.filter((f) => f.startsWith('media/audio/'))).toHaveLength(3)
    const pictures = files.filter((f) => f.startsWith('media/img/'))
    expect(pictures.filter((f) => !f.includes('-'))).toHaveLength(4)
    expect(pictures.filter((f) => f.endsWith('-480.jpg'))).toHaveLength(4)   // one small copy of each, for cards
    for (const f of files) expect(f).toMatch(/^media\/(audio|img|demos)\/[0-9a-f]{20}(-480)?\.(mp3|jpg|m4a)$/)
    const mp3 = fs.readFileSync(path.join(out, files.find((f) => f.endsWith('.mp3'))!))
    expect(mp3.subarray(0, 3).toString('latin1')).not.toBe('ID3') // no tags travel with the audio
  })
  it('drops links to anything that is not public instead of leaving a stub', () => {
    expect(snap.records.relations).toHaveLength(1)
    expect(snap.records.tracks.map((t) => t.displayTitle)).not.toContain('Fixture track held back')
  })
  it('labels a preview that contains fixtures', () => {
    expect(snap.meta.label).toBe('DEVELOPMENT FIXTURE'); expect(snap.meta.fixtures).toBeGreaterThan(50)
  })
  it('refuses to make a production release while any fixture is public, and writes nothing', async () => {
    const prod = path.join(root, 'production')
    await expect(buildSnapshot(payload, { mode: 'production', outDir: prod, lockDir: root })).rejects.toThrow(/Refusing to release: \d+ record\(s\) marked DEVELOPMENT FIXTURE/)
    expect(fs.existsSync(prod)).toBe(false)
  })
  it('lets only one publication run at a time', async () => {
    fs.writeFileSync(path.join(root, 'publish.lock'), 'held')
    await expect(buildSnapshot(payload, { mode: 'preview', outDir: out, lockDir: root })).rejects.toThrow(/Another publication is running/)
    fs.rmSync(path.join(root, 'publish.lock'))
  })
})

describe('the cutting room floor', () => {
  type Room = { meta: Doc; releases: Doc[]; eras: Doc[]; songs: Doc[] }
  const room = () => JSON.parse(fs.readFileSync(path.join(out, 'data', 'cutting-room.json'), 'utf8')) as Room
  const roomText = () => fs.readFileSync(path.join(out, 'data', 'cutting-room.json'), 'utf8')
  const takes = (r: Room) => r.songs.flatMap((s) => s.versions as Doc[])
  const tone = (file: string, hz: number) => { fs.mkdirSync(path.dirname(file), { recursive: true }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=${hz}:duration=3`, '-metadata', 'title=ORIGINAL TAG', '-c:a', 'aac', file]) }
  const track = (id: string, title: string, song: string, more: Doc = {}) => ({ id, title, song, category: 'Unreleased candidates', release: '', session: 'Test sessions', date: '2010-05-06', dateSource: 'File modified', kind: 'Demo', suggested: true, closeMatch: '', review: false, seconds: 3, web: `Web/${id} - ${title}.m4a`, master: `Masters/${id} - ${title}.flac`, lufs: -14, truePeak: -1, ...more })
  const demoDir = path.join(root, 'demo-source')
  const source = (approved: unknown) => {
    const tracks = [track('R001', 'Invented Tune (V2)', 'INVENTED TUNE'), track('R002', 'Invented Tune Rough Mix', 'INVENTED TUNE'), track('R003', 'Other Invented Tune', 'Other Invented Tune')]
    fs.mkdirSync(demoDir, { recursive: true })
    fs.writeFileSync(path.join(demoDir, 'Tracks.json'), JSON.stringify(tracks))
    fs.writeFileSync(path.join(demoDir, 'curation.json'), JSON.stringify({ approved, eras: [{ key: 'test', label: 'Test sessions', sessions: ['Test sessions'] }] }))
    tracks.forEach((t, i) => { const f = path.join(demoDir, t.web); if (!fs.existsSync(f)) tone(f, 300 + i * 60) })
  }

  it('groups recordings by song and keeps near-identical exports out of the main list', async () => {
    await publish()
    const r = room()
    expect(r.meta).toMatchObject({ fixture: true, recordings: 15 })
    const one = r.songs.find((s) => s.title === 'Fixture Song One')!
    expect(one.shelf).toBe('records')
    expect(one.versions).toHaveLength(7)
    expect(one.versions[0].id).toBe('F001') // the order file puts this one first
    expect(one.versions.filter((v: Doc) => v.kind === 'export').map((v: Doc) => v.id).sort()).toEqual(['F003', 'F004'])
    expect(one.versions.filter((v: Doc) => v.kind === 'export').every((v: Doc) => v.primary === false)).toBe(true)
    expect(one.versions.find((v: Doc) => v.id === 'F005').kind).toBe('section')
    expect(one.versions.find((v: Doc) => v.id === 'F006').kind).toBe('remix')
    expect(one.versions.find((v: Doc) => v.id === 'F007').provisional).toBe(true) // an uncertain identification stays provisional
    expect(new Set(r.songs.map((s) => s.slug)).size).toBe(r.songs.length)
  })
  it('files recordings on three shelves: the records, the outtakes, and before the band', () => {
    const r = room()
    expect(r.songs.find((s) => s.title === 'Tone Ladder')!.shelf).toBe('outtakes')
    expect(r.songs.find((s) => s.title === 'Line Check')!.shelf).toBe('before')
    expect(takes(r).find((v) => v.id === 'F008')!.before).toBe(true)
    expect(r.songs.filter((s) => s.shelf === 'outtakes').every((s) => r.eras.some((e) => e.key === s.era))).toBe(true)
  })
  it('shows a date taken from a file only to the month', () => {
    const v = takes(room()).find((x) => x.id === 'F001')!
    expect(v.dateText).toBe('February 2001')
    expect(v.date).toBe('2001-02')
  })
  it('holds back a withheld recording and never copies a source name, a master or a loudness figure', () => {
    const text = roomText()
    expect(text).not.toContain('F016')
    expect(text).not.toContain('Held Back Take')
    expect(text).not.toMatch(/Masters\/|\.flac|Web\/|lufs|truePeak|"master"|"web"/)
    const files = everyFile(path.join(out, 'media', 'demos'))
    expect(files).toHaveLength(15)
    for (const v of takes(room())) expect(fs.existsSync(path.join(out, v.url))).toBe(true)
  })
  it('publishes nothing from a real source until its recordings are approved by name', async () => {
    source([])
    await publish({ demoDir })
    expect(room().meta.fixture).toBe(true) // nothing real is approved, so the preview still shows only fixtures
    expect(roomText()).not.toContain('Invented')
    source(['R001'])
    await publish({ demoDir })
    const r = room()
    expect(r.meta).toMatchObject({ fixture: false, recordings: 1, songs: 1 })
    expect(takes(r).map((v) => v.id)).toEqual(['R001'])
    expect(r.songs[0].title).toBe('INVENTED TUNE') // a song's own capitals are left as filed
    expect(takes(r)[0].label).toBe('Version 2')
    expect(roomText()).not.toMatch(/R002|R003|Rough Mix|Other Invented|Fixture/)
    const files = everyFile(path.join(out, 'media', 'demos'))
    expect(files).toHaveLength(1)
    expect(path.basename(files[0])).toMatch(/^[0-9a-f]{20}\.m4a$/)
    expect(fs.readFileSync(files[0]).includes('ORIGINAL TAG')).toBe(false) // the listening copy carries no tags
  })
  it('refuses a production release that would carry an unapproved recording', async () => {
    source('all')
    const prod = path.join(root, 'prod-room')
    await expect(buildSnapshot(payload, { mode: 'production', outDir: prod, lockDir: root, demoDir })).rejects.toThrow(/DEVELOPMENT FIXTURE/)
    expect(fs.existsSync(prod)).toBe(false)
  })
  it('tidies working titles for display without changing what they say', async () => {
    const { versionLabel, tidy, kindOf, matchKey } = await import('../src/publisher/cuttingRoom')
    const t = (title: string, song: string, more: Doc = {}) => track('X', title, song, more) as never
    const vocab = { v2: 'Version 2', '24b': '24-bit export' }
    expect(tidy('Oscillator In June')).toBe('Oscillator in June')
    expect(matchKey('Tone  Ladder!')).toBe(matchKey('TONE LADDER'))
    expect(versionLabel(t('Tone Ladder', 'Tone Ladder'), 'Tone Ladder', vocab, 'demo')).toBe('Demo')
    expect(versionLabel(t('Tone Ladder (V2)', 'TONE LADDER'), 'Tone Ladder', vocab, 'demo')).toBe('Version 2')
    expect(versionLabel(t('Something Else', 'Tone Ladder'), 'Tone Ladder', vocab, 'demo')).toBe('“Something Else”')
    expect(kindOf(t('a', 'a', { suggested: false }))).toBe('export')
    expect(kindOf(t('a', 'a', { seconds: 20 }))).toBe('sketch')
    expect(kindOf(t('a', 'a', { seconds: 200 }))).toBe('demo')
    expect(kindOf(t('a', 'a', { kind: 'Two-stem remix' }))).toBe('remix')
  })
})

describe('the editorial promise', () => {
  it('add a take, link it to a song, add a show with a partial set, publish a shoot with one frame excluded, then hide the take', async () => {
    const date = (value: string) => ({ value, precision: 'exact' })
    // 1. one test take, linked to an existing song, with permission to stream
    const wav = path.join(root, 'take.wav'), mp3 = path.join(root, 'take.mp3'); media.testTone(wav, 330, 6, 5); media.streamCopy(wav, mp3)
    const master = await mk('assets', { label: 'Promise take (master)', kind: 'audio' }, wav)
    const copy = await mk('renditions', { label: 'Promise take (listening copy)', asset: master.id, purpose: 'stream', metadataStripped: true, approvalState: 'approved', durationS: 6 }, mp3)
    const take = await mk('recordings', { displayTitle: 'Promise take', stage: 'rehearsal', stream: copy.id, master: master.id, state: 'public' })
    await mk('segments', { recording: take.id, work: fx.w2.id, position: 1 })
    await mk('grants', { subject: { relationTo: 'recordings', value: take.id }, use: 'stream', decision: 'allowed' })
    // 2. a show where only part of the set is known; the take's song is in it
    const show = await mk('shows', { title: 'Promise show', venue: fx.hall.id, status: 'played', localDate: date('2003-02-01'), setQuality: 'partial', state: 'public' })
    await mk('set-items', { show: show.id, position: 2, work: fx.w2.id, playedStatus: 'played' })
    // 3. a shoot of three frames, one excluded
    const shoot = await mk('shoots', { title: 'Promise shoot', state: 'public' })
    const frames: Doc[] = []
    for (const [i, pattern] of ['testsrc', 'smptebars', 'rgbtestsrc'].entries()) {
      const png = path.join(root, `p${i}.png`), jpg = path.join(root, `p${i}.jpg`); media.testCard(png, pattern, `${300 + i}x200`); media.displayCopy(png, jpg)
      const m = await mk('assets', { label: `Promise frame ${i + 1} (master)`, kind: 'image' }, png)
      const d = await mk('renditions', { label: `Promise frame ${i + 1} (display)`, asset: m.id, purpose: 'display', metadataStripped: true, approvalState: 'approved' }, jpg)
      const photo = await mk('photos', { shoot: shoot.id, position: i + 1, master: m.id, display: d.id, caption: `Promise frame ${i + 1}`, altText: 'A test card.', state: i === 2 ? 'hidden' : 'public' })
      await mk('grants', { subject: { relationTo: 'photos', value: photo.id }, use: 'display', decision: 'allowed' })
      frames.push({ ...photo, sha: d.sha256 })
    }

    let s = await publish()
    const song = () => s.records.works.find((w) => w.uid === fx.w2.uid)!
    const takesOf = (uid: string) => s.records.segments.filter((x) => x.work.uid === uid).map((x) => x.recording.title)
    // the song, the show and the venue all pick the new records up without anything being entered twice
    expect(takesOf(song().uid)).toContain('Promise take')
    expect(s.records['set-items'].filter((i) => i.work?.uid === song().uid).map((i) => i.show.title)).toEqual(['Promise show'])
    expect(s.records.shows.filter((x) => x.venue.uid === fx.hall.uid).map((x) => x.title)).toContain('Promise show')
    expect(s.records.shows.find((x) => x.title === 'Promise show')!.setQuality).toBe('partial')
    // two frames are out; the excluded one has no record, no reference and no file
    expect(s.records.photos.filter((p) => p.shoot?.title === 'Promise shoot').map((p) => p.caption)).toEqual(expect.arrayContaining(['Promise frame 1', 'Promise frame 2']))
    const dump = () => JSON.stringify(s) + everyFile(path.join(out, 'media')).join('\n')
    expect(dump()).not.toContain(frames[2].uid)
    expect(dump()).not.toContain('Promise frame 3')
    expect(dump()).not.toContain(frames[2].sha.slice(0, 20))
    expect(dump()).toContain(frames[0].sha.slice(0, 20))
    const takeFile = s.records.recordings.find((r) => r.displayTitle === 'Promise take')!.audio.url
    expect(fs.existsSync(path.join(out, takeFile))).toBe(true)

    // 4. hide the take: every reference goes, and so does the file
    await payload.update({ collection: 'recordings' as never, id: take.id, overrideAccess: true, data: { state: 'hidden' } as never })
    s = await publish()
    expect(s.records.recordings.map((r) => r.displayTitle)).not.toContain('Promise take')
    expect(takesOf(song().uid)).not.toContain('Promise take')
    expect(dump()).not.toContain(take.uid)
    expect(fs.existsSync(path.join(out, takeFile))).toBe(false)
    // the show it was played at is untouched
    expect(s.records['set-items'].filter((i) => i.work?.uid === song().uid)).toHaveLength(1)
  })
})

describe('spreadsheets', () => {
  const sheet = (kind: string, text: string) => ({ kind, rows: csv.parseCsv(text) })
  it('a dry run reports problems and changes nothing', async () => {
    const before = (await payload.count({ collection: 'venues' as never, overrideAccess: true })).totalDocs
    const plan = await csv.planImport(payload, [
      sheet('venues', 'uid,name,city,timezone\nven_test_room,Test Room,Testville,America/New_York\n,Fixture Hall,Testville,\nven_test_room,Test Room Again,,\n'),
      sheet('shows', 'uid,title,venue,status,localDate.value,localDate.precision\nshw_test_one,Test show one,ven_test_room,played,2003-03-01,exact\nshw_test_two,Test show two,ven_nowhere_at_all,played,2003-03-02,exact\nshw_test_three,Test show three,ven_test_room,sold-out,2003-03-03,exact\n'),
    ])
    expect(plan.ok).toBe(false)
    expect(plan.duplicates.join()).toMatch(/"Fixture Hall" already exists as ven_/)
    expect(plan.duplicates.join()).toMatch(/ven_test_room appears twice/)
    expect(plan.unresolved.join()).toMatch(/venue points at ven_nowhere_at_all, which does not exist/)
    expect(plan.errors.join()).toMatch(/status "sold-out" is not one of/)
    expect((await payload.count({ collection: 'venues' as never, overrideAccess: true })).totalDocs).toBe(before)
    await expect(csv.applyImport(payload, plan, 'should not apply')).rejects.toThrow(/Nothing was changed/)
  })
  it('applies a clean batch by ID, updates on a second pass, flags a stale sheet, and rolls back', async () => {
    const venues = 'uid,name,city,timezone,fixture\nven_test_room,Test Room,Testville,America/New_York,yes\n'
    const shows = 'uid,title,venue,status,localDate.value,localDate.precision,fixture\nshw_test_one,Test show one,ven_test_room,played,2003-03-01,exact,yes\n'
    const first = await csv.planImport(payload, [sheet('venues', venues), sheet('shows', shows)])
    expect(first.ok).toBe(true); expect(first.items.map((i) => i.action)).toEqual(['create', 'create'])
    const applied = await csv.applyImport(payload, first, 'test batch one')
    expect(applied.created).toBe(2)
    const show = (await payload.find({ collection: 'shows' as never, where: { uid: { equals: 'shw_test_one' } }, depth: 1, overrideAccess: true })).docs[0] as Doc
    expect(show.venue.uid).toBe('ven_test_room'); expect(show.state).toBe('draft')

    // same IDs again: an update, not a second copy
    const second = await csv.planImport(payload, [sheet('venues', 'uid,revision,name,city\nven_test_room,1,Test Room,Newtown\n')])
    expect(second.items[0]).toMatchObject({ action: 'update', changed: ['city'] })
    const applied2 = await csv.applyImport(payload, second, 'test batch two')
    // a sheet exported before that edit is now stale
    const stale = await csv.planImport(payload, [sheet('venues', 'uid,revision,name,city\nven_test_room,1,Test Room,Oldtown\n')])
    expect(stale.ok).toBe(false); expect(stale.conflicts.join()).toMatch(/revision 2 in the archive but the sheet was made from revision 1/)

    expect(await csv.rollbackImport(payload, applied2.batch.id)).toEqual({ removed: 0, restored: 1 })
    expect(((await payload.find({ collection: 'venues' as never, where: { uid: { equals: 'ven_test_room' } }, overrideAccess: true })).docs[0] as Doc).city).toBe('Testville')
    expect(await csv.rollbackImport(payload, applied.batch.id)).toEqual({ removed: 2, restored: 0 })
    expect((await payload.find({ collection: 'shows' as never, where: { uid: { equals: 'shw_test_one' } }, overrideAccess: true })).totalDocs).toBe(0)
  })
  it('exports cannot run formulas when opened in a spreadsheet', async () => {
    await mk('venues', { name: '=HYPERLINK("https://example.invalid","click")', city: '+1 Testville' })
    const text = await csv.exportCsv(payload, 'venues')
    expect(text).toContain(`"'=HYPERLINK(""https://example.invalid"",""click"")"`)
    expect(text).toContain("'+1 Testville")
    expect(text.split('\n').filter((l) => /^[=+\-@]/.test(l) || /,[=+\-@]/.test(l))).toEqual([])
    const back = csv.parseCsv(text).find((r) => r.name.startsWith('=HYPERLINK'))
    expect(back?.city).toBe('+1 Testville') // and the text survives a round trip unchanged
  })
})

describe('backup and restore', () => {
  it('restores into an empty folder and matches the original record for record, file for file', async () => {
    const made = await bk.backup(payload, path.join(root, 'backups'))
    const target = path.join(root, 'restored')
    const r = bk.restoreInto(made.dest, target)
    expect(r.problems).toEqual([])
    const db = createClient({ url: `file:${path.join(target, 'archive.db')}` })
    for (const [table, kind] of [['works', 'works'], ['recordings', 'recordings'], ['grants', 'grants'], ['photos', 'photos']] as const) {
      const n = Number((await db.execute(`select count(*) as n from ${table}`)).rows[0].n)
      expect(n).toBe(made.counts[kind]); expect(n).toBeGreaterThan(0)
    }
    db.close()
    const masters = everyFile(path.join(root, 'private')).length
    expect(everyFile(path.join(target, 'private')).length).toBe(masters)
    expect(() => bk.restoreInto(made.dest, target)).toThrow(/only into an empty folder/)
  })
})
