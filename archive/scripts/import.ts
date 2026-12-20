// Spreadsheet intake from the command line. Sheets are read in the order given, so later ones may point at earlier ones.
//   npm run import -- --dry-run works=sheets/works.csv tracks=sheets/tracks.csv
//   npm run import -- --apply --label "first batch" works=sheets/works.csv
//   npm run import -- --rollback imp_xxxxxxxx
//   npm run import -- --export venues > venues.csv
//   npm run import -- --template shows           (just the header row)
import config from '@payload-config'
import fs from 'fs'
import { getPayload } from 'payload'
import { applyImport, columnsFor, exportCsv, parseCsv, planImport, rollbackImport } from '../src/import/csv'

const args = process.argv.slice(2).filter((a) => a !== '--')
const flag = (n: string) => args.includes(n)
const after = (n: string) => args[args.indexOf(n) + 1]
const payload = await getPayload({ config })
try {
  if (flag('--export')) process.stdout.write(await exportCsv(payload, after('--export')))
  else if (flag('--template')) console.log(columnsFor(payload, after('--template')).join(','))
  else if (flag('--rollback')) {
    const b = (await payload.find({ collection: 'import-batches', where: { uid: { equals: after('--rollback') } }, limit: 1, overrideAccess: true })).docs[0]
    if (!b) throw new Error('No such batch.')
    console.log(await rollbackImport(payload, b.id))
  } else {
    const sheets = args.filter((a) => /^[a-z-]+=/.test(a)).map((a) => { const [kind, ...p] = a.split('='); return { kind, rows: parseCsv(fs.readFileSync(p.join('='), 'utf8')) } })
    const plan = await planImport(payload, sheets, { allowDuplicates: flag('--allow-duplicates') })
    const n = (a: string) => plan.items.filter((i) => i.action === a).length
    console.log(`${n('create')} to create, ${n('update')} to update, ${n('unchanged')} unchanged`)
    for (const [name, list] of [['Errors', plan.errors], ['Duplicates', plan.duplicates], ['Unresolved links', plan.unresolved], ['Conflicts', plan.conflicts]] as const)
      if (list.length) console.log(`${name}:\n  ${list.join('\n  ')}`)
    if (flag('--apply')) { const r = await applyImport(payload, plan, after('--label') ?? `import ${new Date().toISOString()}`); console.log(`Applied as ${r.batch.uid}: ${r.created} created, ${r.updated} updated.`) }
    else console.log(plan.ok ? 'Dry run only. Nothing was changed. Add --apply to do it.' : 'Dry run only. Fix the problems above first.')
  }
  process.exit(0)
} catch (e) { console.error(String((e as Error).message)); process.exit(1) }
