// npm run seed   : fill an empty private archive with DEVELOPMENT FIXTURE records.
import config from '@payload-config'
import { getPayload } from 'payload'
import { seedFixtures } from '../src/fixtures/seed'

const payload = await getPayload({ config })
const existing = await payload.count({ collection: 'works', overrideAccess: true })
if (existing.totalDocs) { console.log('The archive already has records. Seed only an empty one.'); process.exit(1) }
const made = await seedFixtures(payload)
console.log(`Seeded fixtures: ${Object.keys(made).length} named records and their attachments.`)
process.exit(0)
