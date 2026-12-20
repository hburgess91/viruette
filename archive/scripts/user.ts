// Creates the first editor. The password is read from the environment and never printed.
//   ARCHIVE_USER_EMAIL=you@example.com ARCHIVE_USER_PASSWORD=... npm run user
import config from '@payload-config'
import { getPayload } from 'payload'

const email = process.env.ARCHIVE_USER_EMAIL, password = process.env.ARCHIVE_USER_PASSWORD
if (!email || !password || password.length < 12) { console.error('Set ARCHIVE_USER_EMAIL and ARCHIVE_USER_PASSWORD (12 characters or more).'); process.exit(1) }
const payload = await getPayload({ config })
const found = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, overrideAccess: true })
if (found.docs.length) console.log('That editor already exists. Nothing changed.')
else { await payload.create({ collection: 'users', data: { email, password, role: 'publisher' }, overrideAccess: true }); console.log(`Editor created: ${email}`) }
process.exit(0)
