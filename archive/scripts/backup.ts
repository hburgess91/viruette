// Backup and restore from the command line.
//   npm run backup -- ../../backups          one consistent copy of the database and every private file
//   npm run backup -- --restore <backup folder> <empty folder>     copy back, verify every checksum, and count the records
import config from '@payload-config'
import { createClient } from '@libsql/client'
import path from 'path'
import { getPayload } from 'payload'
import { backup, restoreInto } from '../src/backup/backup'

const args = process.argv.slice(2).filter((a) => a !== '--')
try {
  if (args[0] === '--restore') {
    const r = restoreInto(path.resolve(args[1]), path.resolve(args[2]))
    if (r.problems.length) throw new Error(`Restore failed verification:\n  ${r.problems.join('\n  ')}`)
    // open the restored copy on its own and count what is in it
    const db = createClient({ url: `file:${path.join(r.target, 'archive.db')}` })
    let differ = 0
    for (const [kind, expected] of Object.entries(r.counts)) {
      const table = kind.replace(/-/g, '_')
      const n = Number((await db.execute(`select count(*) as n from "${table}"`)).rows[0].n)
      if (n !== expected) { differ++; console.log(`  ${kind}: expected ${expected}, found ${n}`) }
    }
    if (differ) throw new Error('Record counts in the restored copy differ from the backup manifest.')
    console.log(`Restored ${r.files} files into ${r.target}. Every checksum matches and all ${Object.keys(r.counts).length} record counts agree.`)
  } else {
    const payload = await getPayload({ config })
    const b = await backup(payload, path.resolve(args[0] ?? 'data/backups'))
    console.log(`Backup written to ${b.dest}: ${b.files} files, ${Object.values(b.counts).reduce((a, n) => a + n, 0)} records.`)
  }
  process.exit(0)
} catch (e) { console.error(String((e as Error).message)); process.exit(1) }
