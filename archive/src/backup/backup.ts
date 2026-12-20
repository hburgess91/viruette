// A backup is one consistent copy of the database plus every private file, with a checksum for each.
// A restore goes into an empty folder and is verified before anyone relies on it.
import { createHash } from 'crypto'
import fs from 'fs'
import path from 'path'
import type { Payload } from 'payload'
import { PRIVATE_DIR } from '../schema/entities'

const sha = (f: string) => createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const walk = (dir: string): string[] => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])).sort() : [])

export async function backup(payload: Payload, destRoot: string, now = new Date()) {
  const dest = path.join(destRoot, `backup_${now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`)
  fs.mkdirSync(dest, { recursive: true })
  // VACUUM INTO takes a transactionally consistent copy even while the editor is open
  await (payload.db as any).drizzle.run(`VACUUM INTO '${path.join(dest, 'archive.db').replace(/'/g, "''")}'`)
  const files: Record<string, string> = { 'archive.db': sha(path.join(dest, 'archive.db')) }
  for (const f of walk(PRIVATE_DIR)) {
    const relPath = path.join('private', path.relative(PRIVATE_DIR, f))
    fs.mkdirSync(path.dirname(path.join(dest, relPath)), { recursive: true })
    fs.copyFileSync(f, path.join(dest, relPath)); files[relPath] = sha(f)
  }
  const counts: Record<string, number> = {}
  for (const k of Object.keys(payload.collections)) counts[k] = (await payload.count({ collection: k as never, overrideAccess: true })).totalDocs
  fs.writeFileSync(path.join(dest, 'manifest.json'), JSON.stringify({ madeAt: now.toISOString(), files, counts }, null, 1))
  return { dest, files: Object.keys(files).length, counts }
}

/** Copies a backup into an empty folder and checks every file against the manifest. */
export function restoreInto(backupDir: string, target: string) {
  if (fs.existsSync(target) && fs.readdirSync(target).length) throw new Error('Restore only into an empty folder, never over a working archive.')
  const manifest = JSON.parse(fs.readFileSync(path.join(backupDir, 'manifest.json'), 'utf8'))
  const problems: string[] = []
  for (const [relPath, sum] of Object.entries(manifest.files as Record<string, string>)) {
    const from = path.join(backupDir, relPath), to = path.join(target, relPath === 'archive.db' ? 'archive.db' : relPath)
    if (!fs.existsSync(from)) { problems.push(`missing from backup: ${relPath}`); continue }
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to)
    if (sha(to) !== sum) problems.push(`checksum differs: ${relPath}`)
  }
  return { target, files: Object.keys(manifest.files).length, counts: manifest.counts as Record<string, number>, problems }
}
