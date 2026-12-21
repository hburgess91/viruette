// npm run publish:preview            fixtures allowed and labelled
// npm run publish:release            refuses fixtures and anything unapproved
// add --real-only to a preview to leave out every development fixture
import config from '@payload-config'
import path from 'path'
import { getPayload } from 'payload'
import { buildSnapshot } from '../src/publisher/snapshot'

const args = process.argv.slice(2)
const mode = args.includes('--production') ? 'production' : 'preview'
const outDir = path.resolve(process.env.SNAPSHOT_DIR || '../snapshot')
const payload = await getPayload({ config })
try {
  const r = await buildSnapshot(payload, { mode, outDir, asIfApproved: args.includes('--as-if-approved'), realOnly: args.includes('--real-only') })
  console.log(`${r.snapshotId} (${r.mode}): ${r.eligible} public records, ${r.rejected.length} held back, ${r.files} files, ${r.fixtures} fixtures`)
  console.log(`demo archive: ${r.demos.recordings} recordings of ${r.demos.songs} songs public, ${r.demos.held} held back, ${r.demos.flags.length} points for review (listed in the receipt)`)
  console.log(`output ${r.outDir}\nhash   ${r.outputHash}`)
  process.exit(0)
} catch (e) { console.error(String((e as Error).message)); process.exit(1) }
