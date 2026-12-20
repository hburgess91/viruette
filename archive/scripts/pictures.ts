// Files pictures from a private sheet: master, a metadata-stripped display copy, the picture record and its permission,
// and (optionally) sets it as a release's artwork. Safe to run twice: a picture whose id already exists is skipped.
//   npm run pictures -- data/intake/<folder>/pictures.json
// Sheet: [{ uid, file (beside the sheet), caption, altText, creditPublic?, release? (uid), grant? (allowed|pending|...), grantor?, pressOk? }]
import fs from 'fs'
import os from 'os'
import path from 'path'
import config from '@payload-config'
import { getPayload } from 'payload'
import { displayCopy } from '../src/media/derive'

const sheet = process.argv.slice(2).find((a) => a.endsWith('.json'))
if (!sheet) { console.error('Give the path of a pictures sheet (.json).'); process.exit(1) }
const rows = JSON.parse(fs.readFileSync(sheet, 'utf8')) as Record<string, any>[]
const payload = await getPayload({ config })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-'))
const one = async (collection: string, uid: string) => (await payload.find({ collection: collection as never, where: { uid: { equals: uid } }, limit: 1, overrideAccess: true })).docs[0] as Record<string, any> | undefined
const mk = async (collection: string, data: Record<string, any>, filePath?: string) => {
  try { return (await payload.create({ collection: collection as never, overrideAccess: true, data: data as never, ...(filePath ? { filePath } : {}) })) as Record<string, any> }
  catch (e: any) { console.error(`Could not file into ${collection}: ${e.message} ${JSON.stringify(e.data?.errors ?? '')}`); process.exit(1) }
}
let made = 0
for (const r of rows) {
  if (!r.uid || !r.file || !r.caption || !r.altText) { console.error(`Skipped a row without uid, file, caption or altText.`); continue }
  let photo = await one('photos', r.uid)
  if (!photo) {
    const src = path.resolve(path.dirname(sheet), r.file), jpg = path.join(tmp, `${r.uid}.jpg`)
    displayCopy(src, jpg)
    const master = await mk('assets', { label: `${r.caption} (master)`, kind: 'image', quarantineState: 'checked', originalName: path.basename(src), state: 'draft' }, src)
    const display = await mk('renditions', { label: `${r.caption} (display copy)`, asset: master.id, purpose: 'display', encoding: 'jpeg', metadataStripped: true, approvalState: 'approved', credit: r.creditPublic ?? null, state: 'draft' }, jpg)
    photo = await mk('photos', { uid: r.uid, caption: r.caption, altText: r.altText, creditPublic: r.creditPublic ?? null, pressOk: !!r.pressOk, position: r.position ?? 1, master: master.id, display: display.id, state: r.state ?? 'review' })
    await mk('grants', { subject: { relationTo: 'photos', value: photo.id }, use: 'display', decision: r.grant ?? 'pending', territory: 'worldwide', reviewDate: new Date().toISOString(), grantor: r.grantor ?? null, state: 'draft' })
    made++
  }
  if (r.release) {
    const rel = await one('releases', r.release)
    if (!rel) console.error(`No release ${r.release} for ${r.uid}.`)
    else if ((rel.artwork?.id ?? rel.artwork) !== photo.id) await payload.update({ collection: 'releases', id: rel.id, data: { artwork: photo.id } as never, overrideAccess: true })
  }
}
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`${made} picture(s) filed, ${rows.length - made} already there.`)
process.exit(0)
