import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { entities } from './schema/entities'
import { FrontDesk } from './schema/desk'
import { Users } from './schema/users'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' / Viruette Municipal Archive (private)' },
  },
  collections: [Users, ...entities],
  globals: [FrontDesk],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: sqliteAdapter({
    client: { url: process.env.DATABASE_URL || '' },
    migrationDir: path.resolve(dirname, 'migrations'),
    // The schema changes only through migrations that are kept in version control.
    push: false,
  }),
  // No public API surface: the archive answers only to signed-in editors on a private machine.
  graphQL: { disable: true },
  cors: [],
  telemetry: false,
  sharp,
})
