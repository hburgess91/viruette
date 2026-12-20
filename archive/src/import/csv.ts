// Spreadsheets in and out. A dry run changes nothing; an applied batch can be rolled back.
import type { Payload } from 'payload'

type Doc = Record<string, any>
export interface Sheet { kind: string; rows: Record<string, string>[] }
export interface PlanItem { kind: string; uid: string | null; line: number; action: 'create' | 'update' | 'unchanged'; data: Doc; changed: string[] }
export interface Plan {
  items: PlanItem[]
  errors: string[]          // bad columns, bad values
  duplicates: string[]      // the same thing twice
  unresolved: string[]      // points at an ID nobody has
  conflicts: string[]       // edited in the archive since the sheet was exported
  ok: boolean
}

const RISKY = /^[=+\-@\t\r]/
/** Stops a spreadsheet from treating a cell as a formula when the export is opened. */
export const neutralise = (v: string) => (RISKY.test(v) ? `'${v}` : v)
const restore = (v: string) => (v.startsWith("'") && RISKY.test(v.slice(1)) ? v.slice(1) : v)

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false
  const s = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((x) => x !== '')) rows.push(row); row = [] }
    else cell += c
  }
  row.push(cell); if (row.some((x) => x !== '')) rows.push(row)
  const head = (rows.shift() ?? []).map((h) => h.trim())
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, restore((r[i] ?? '').trim())])))
}
export const toCsv = (head: string[], rows: Record<string, unknown>[]) =>
  [head, ...rows.map((r) => head.map((h) => r[h] ?? ''))].map((r) => r.map((v) => { const t = neutralise(String(v)); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }).join(',')).join('\n') + '\n'

function flat(fields: any[]): any[] {
  const out: any[] = []
  for (const f of fields) { if (f.name) out.push(f); else if (Array.isArray(f.fields)) out.push(...flat(f.fields)) }
  return out
}
const cols = (payload: Payload) => payload.collections as unknown as Record<string, { config: any }>
const kindOfUid = (payload: Payload, uid: string) => Object.keys(cols(payload)).find((k) => cols(payload)[k].config.custom?.prefix === uid.split('_')[0])

/** Columns a sheet for this kind may have. Groups are written as `issued.value`, `issued.precision`. */
export function columnsFor(payload: Payload, kind: string): string[] {
  const out = ['uid', 'revision']
  for (const f of flat(cols(payload)[kind].config.fields)) {
    if (['uid', 'revision', 'approvedRevision', 'aliases'].includes(f.name) || ['join', 'array', 'json', 'upload'].includes(f.type)) continue
    if (f.admin?.readOnly) continue
    if (f.type === 'group') out.push(...flat(f.fields).map((g) => `${f.name}.${g.name}`))
    else out.push(f.name)
  }
  return out
}

export async function planImport(payload: Payload, sheets: Sheet[], opts: { allowDuplicates?: boolean } = {}): Promise<Plan> {
  const plan: Plan = { items: [], errors: [], duplicates: [], unresolved: [], conflicts: [], ok: false }
  const pending = new Set<string>() // IDs this batch will create, so later sheets may point at them
  const seen = new Set<string>()
  const find = async (kind: string, uid: string) => (await payload.find({ collection: kind as never, where: { uid: { equals: uid } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as Doc | undefined
  const idOf = new Map<string, Doc | null>()
  const lookup = async (uid: string) => { if (!idOf.has(uid)) { const k = kindOfUid(payload, uid); idOf.set(uid, k ? ((await find(k, uid)) ?? null) : null) } return idOf.get(uid) }

  for (const sheet of sheets) {
    const c = cols(payload)[sheet.kind]
    if (!c?.config.custom?.prefix) { plan.errors.push(`${sheet.kind}: not a kind of record`); continue }
    const prefix = c.config.custom.prefix as string, fields = flat(c.config.fields), allowed = new Set(columnsFor(payload, sheet.kind)), titleField = c.config.admin.useAsTitle as string
    const titles = new Map<string, number>()
    for (let n = 0; n < sheet.rows.length; n++) {
      const r = sheet.rows[n], line = n + 2, at = `${sheet.kind} line ${line}`
      const unknown = Object.keys(r).filter((h) => h && !allowed.has(h))
      if (unknown.length) { plan.errors.push(`${at}: unknown column ${unknown.join(', ')}`); continue }
      const uid = r.uid || null
      if (uid && !new RegExp(`^${prefix}_[a-z0-9][a-z0-9_-]{2,60}$`).test(uid)) { plan.errors.push(`${at}: "${uid}" is not a valid ${prefix}_ ID`); continue }
      if (uid) { if (seen.has(uid)) { plan.duplicates.push(`${at}: ${uid} appears twice in this batch`); continue } seen.add(uid) }
      const before = uid ? await find(sheet.kind, uid) : undefined
      const data: Doc = {}; let bad = false
      for (const [h, raw] of Object.entries(r)) {
        if (h === 'uid' || h === 'revision' || raw === '') continue
        const [name, sub] = h.split('.'), f = fields.find((x) => x.name === name), leaf = sub ? flat(f.fields).find((x: any) => x.name === sub) : f
        let v: unknown = raw
        if (leaf.type === 'number') { v = Number(raw); if (Number.isNaN(v)) { plan.errors.push(`${at}: ${h} "${raw}" is not a number`); bad = true; continue } }
        else if (leaf.type === 'checkbox') v = /^(1|true|yes|y)$/i.test(raw)
        else if (leaf.type === 'select' && !leaf.options.some((o: any) => (o.value ?? o) === raw)) { plan.errors.push(`${at}: ${h} "${raw}" is not one of ${leaf.options.map((o: any) => o.value ?? o).join(', ')}`); bad = true; continue }
        else if (leaf.type === 'date' && Number.isNaN(Date.parse(raw))) { plan.errors.push(`${at}: ${h} "${raw}" is not a date`); bad = true; continue }
        else if (leaf.type === 'relationship') {
          const ids = raw.split(';').map((x) => x.trim()).filter(Boolean), out: unknown[] = []
          for (const id of ids) {
            const k = kindOfUid(payload, id), okKind = k && (Array.isArray(leaf.relationTo) ? leaf.relationTo.includes(k) : leaf.relationTo === k)
            const target = okKind ? await lookup(id) : null
            if (!okKind) { plan.errors.push(`${at}: ${h} cannot point at ${id}`); bad = true }
            else if (!target && !pending.has(id)) { plan.unresolved.push(`${at}: ${h} points at ${id}, which does not exist`); bad = true }
            else out.push({ __uid: id, __kind: k, __poly: Array.isArray(leaf.relationTo) })
          }
          v = leaf.hasMany ? out : out[0]
        }
        if (sub) (data[name] ??= {})[sub] = v; else data[name] = v
      }
      if (bad) continue
      const title = String(data[titleField] ?? before?.[titleField] ?? '').toLowerCase()
      if (!uid && title) {
        const twin = (await payload.find({ collection: sheet.kind as never, where: { [titleField]: { equals: data[titleField] } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as Doc | undefined
        if (twin || titles.has(title)) { plan.duplicates.push(`${at}: "${data[titleField]}" ${twin ? `already exists as ${twin.uid}` : `is also on line ${titles.get(title)}`}. Add its ID to update it.`); if (!opts.allowDuplicates) continue }
        titles.set(title, line)
      }
      if (before && r.revision && Number(r.revision) !== before.revision) { plan.conflicts.push(`${at}: ${uid} is at revision ${before.revision} in the archive but the sheet was made from revision ${r.revision}`); continue }
      const changed = before ? Object.keys(data).filter((k) => JSON.stringify(norm(data[k])) !== JSON.stringify(norm(pickSame(before[k], data[k])))) : Object.keys(data)
      plan.items.push({ kind: sheet.kind, uid, line, action: before ? (changed.length ? 'update' : 'unchanged') : 'create', data, changed })
      if (!before && uid) pending.add(uid)
    }
  }
  plan.ok = !plan.errors.length && !plan.unresolved.length && !plan.conflicts.length && (opts.allowDuplicates || !plan.duplicates.length)
  return plan
}
const norm = (v: any): any => (v && typeof v === 'object' && '__uid' in v ? v.__uid : Array.isArray(v) ? v.map(norm) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, norm(x)])) : v instanceof Date ? v.toISOString() : v)
// compare only what the sheet supplied; relationships are compared after resolving, so treat them as changed
const pickSame = (before: any, incoming: any): any => (incoming && typeof incoming === 'object' && !Array.isArray(incoming) && !('__uid' in incoming) ? Object.fromEntries(Object.keys(incoming).map((k) => [k, before?.[k]])) : before)

export async function applyImport(payload: Payload, plan: Plan, label: string): Promise<{ batch: Doc; created: number; updated: number }> {
  if (!plan.ok) throw new Error('This batch has problems. Nothing was changed.')
  const undo: { created: { kind: string; id: unknown }[]; updated: { kind: string; id: unknown; before: Doc }[] } = { created: [], updated: [] }
  const ids = new Map<string, unknown>()
  const resolve = async (v: any): Promise<any> => {
    if (Array.isArray(v)) return Promise.all(v.map(resolve))
    if (v && typeof v === 'object' && '__uid' in v) {
      if (!ids.has(v.__uid)) ids.set(v.__uid, ((await payload.find({ collection: v.__kind as never, where: { uid: { equals: v.__uid } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as Doc)?.id)
      return v.__poly ? { relationTo: v.__kind, value: ids.get(v.__uid) } : ids.get(v.__uid)
    }
    if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await resolve(x)])))
    return v
  }
  try {
    for (const it of plan.items) {
      if (it.action === 'unchanged') continue
      const data = await resolve(it.data)
      if (it.action === 'create') {
        const doc = (await payload.create({ collection: it.kind as never, overrideAccess: true, data: { ...data, ...(it.uid ? { uid: it.uid } : {}) } as never })) as Doc
        undo.created.push({ kind: it.kind, id: doc.id }); ids.set(doc.uid, doc.id)
      } else {
        const before = (await payload.find({ collection: it.kind as never, where: { uid: { equals: it.uid } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as Doc
        undo.updated.push({ kind: it.kind, id: before.id, before: Object.fromEntries(Object.keys(data).map((k) => [k, before[k] ?? null])) })
        await payload.update({ collection: it.kind as never, id: before.id, overrideAccess: true, data: data as never })
      }
    }
  } catch (e) {
    await revert(payload, undo)
    await payload.create({ collection: 'import-batches' as never, overrideAccess: true, data: { label, status: 'failed', report: { error: String((e as Error).message) }, state: 'draft' } as never })
    throw new Error(`Import stopped and was undone: ${(e as Error).message}`)
  }
  const batch = (await payload.create({ collection: 'import-batches' as never, overrideAccess: true, data: { label, status: 'applied', report: { created: undo.created.length, updated: undo.updated.length }, undo, state: 'draft' } as never })) as Doc
  return { batch, created: undo.created.length, updated: undo.updated.length }
}
async function revert(payload: Payload, undo: Doc) {
  for (const u of [...undo.updated].reverse()) await payload.update({ collection: u.kind as never, id: u.id, overrideAccess: true, data: u.before as never })
  for (const c of [...undo.created].reverse()) await payload.delete({ collection: c.kind as never, id: c.id, overrideAccess: true })
}
export async function rollbackImport(payload: Payload, batchId: unknown) {
  const batch = (await payload.findByID({ collection: 'import-batches' as never, id: batchId as never, overrideAccess: true })) as Doc
  if (batch.status !== 'applied') throw new Error(`Batch ${batch.uid} is ${batch.status}; only an applied batch can be rolled back.`)
  await revert(payload, batch.undo)
  await payload.update({ collection: 'import-batches' as never, id: batch.id, overrideAccess: true, data: { status: 'rolled-back' } as never })
  return { removed: batch.undo.created.length, restored: batch.undo.updated.length }
}

export async function exportCsv(payload: Payload, kind: string): Promise<string> {
  const head = columnsFor(payload, kind), fields = flat(cols(payload)[kind].config.fields)
  const { docs } = await payload.find({ collection: kind as never, depth: 1, pagination: false, overrideAccess: true })
  const uidOf = (v: any) => (v == null ? '' : typeof v === 'object' ? (v.value?.uid ?? v.uid ?? '') : '')
  return toCsv(head, (docs as Doc[]).map((d) => Object.fromEntries(head.map((h) => {
    const [name, sub] = h.split('.'), f = fields.find((x) => x.name === name), v = sub ? d[name]?.[sub] : d[name]
    if (f?.type === 'relationship' && !sub) return [h, Array.isArray(v) ? v.map(uidOf).join(';') : uidOf(v)]
    return [h, v ?? '']
  }))))
}
