// Fields, vocabularies and behaviour shared by every record in the archive.
import { randomBytes } from 'crypto'
import type { CollectionConfig, Field } from 'payload'

export const STATES = ['draft', 'review', 'cleared', 'scheduled', 'public', 'hidden', 'withdrawn'] as const
export const PRECISIONS = ['exact', 'month', 'year', 'approximate', 'range', 'unknown'] as const
export const USES = ['display', 'stream', 'lyric', 'clip', 'compare', 'radio', 'download', 'press', 'embed', 'social', 'stem', 'syndicate'] as const
export const DECISIONS = ['unknown', 'pending', 'allowed', 'refused', 'withdrawn'] as const
export const SHOW_STATUS = ['lead', 'announced', 'postponed', 'cancelled', 'played', 'disputed'] as const
export const SET_QUALITY = ['unknown', 'planned', 'partial', 'reconstructed', 'complete', 'disputed'] as const
export const STAGES = ['fragment', 'writing', 'rehearsal', 'arrangement', 'studio', 'issued'] as const
export const OUTCOMES = ['retained', 'rewritten', 'abandoned', 'absorbed', 'open', 'unknown'] as const
export const SYNC_MODES = ['independent', 'landmark', 'aligned'] as const
export const VERBS = ['depicts', 'discusses', 'developed_from', 'incorporates_part_of', 'editorial_pairing'] as const

export const FIXTURE_LABEL = 'DEVELOPMENT FIXTURE'

const B32 = '0123456789abcdefghjkmnpqrstvwxyz'
/** Immutable ID: a type prefix, then time and randomness. Never reused, never edited, never derived from a title. */
export function newUid(prefix: string): string {
  let t = Date.now(), time = ''
  for (let i = 0; i < 9; i++) { time = B32[t % 32] + time; t = Math.floor(t / 32) }
  const r = [...randomBytes(7)].map((b) => B32[b % 32]).join('')
  return `${prefix}_${time}${r}`
}

export const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

const PARTIAL_DATE = /^\d{4}(-\d{2}(-\d{2}(T\d{2}:\d{2}(:\d{2})?)?)?)?$/

/** A date that admits what is not known: text value, stated precision, and the zone it was local to. */
export const when = (name: string, label?: string): Field => ({
  name, label, type: 'group',
  fields: [
    { type: 'row', fields: [
      { name: 'value', type: 'text', admin: { width: '34%', description: 'YYYY, YYYY-MM, YYYY-MM-DD or YYYY-MM-DDTHH:MM. Leave empty if unknown.' },
        validate: (v: unknown) => !v || PARTIAL_DATE.test(String(v)) || 'Use YYYY, YYYY-MM, YYYY-MM-DD or YYYY-MM-DDTHH:MM' },
      { name: 'end', type: 'text', admin: { width: '22%', description: 'Only for a range.' },
        validate: (v: unknown) => !v || PARTIAL_DATE.test(String(v)) || 'Use YYYY, YYYY-MM or YYYY-MM-DD' },
      { name: 'precision', type: 'select', options: [...PRECISIONS], defaultValue: 'unknown', admin: { width: '22%' } },
      { name: 'timeZone', type: 'text', admin: { width: '22%', description: 'e.g. America/New_York' } },
    ] },
  ],
})

export const rel = (name: string, relationTo: string | string[], extra: Record<string, unknown> = {}): Field =>
  ({ name, type: 'relationship', relationTo, ...extra }) as Field
export const text = (name: string, extra: Record<string, unknown> = {}): Field => ({ name, type: 'text', ...extra }) as Field
export const long = (name: string, extra: Record<string, unknown> = {}): Field => ({ name, type: 'textarea', ...extra }) as Field
export const num = (name: string, extra: Record<string, unknown> = {}): Field => ({ name, type: 'number', ...extra }) as Field
export const pick = (name: string, options: readonly string[], extra: Record<string, unknown> = {}): Field =>
  ({ name, type: 'select', options: [...options], ...extra }) as Field
export const flag = (name: string, extra: Record<string, unknown> = {}): Field =>
  ({ name, type: 'checkbox', defaultValue: false, ...extra }) as Field
/** Never leaves the private machine, whatever the record's state. */
export const privately = (f: Field): Field => {
  const a = ((f as { admin?: Record<string, unknown> }).admin ??= {})
  a.description = `Private. Never published.${a.description ? ' ' + a.description : ''}`
  ;((f as { custom?: Record<string, unknown> }).custom ??= {}).private = true
  return f
}

export interface EntityDef {
  slug: string
  prefix: string
  singular: string
  plural: string
  group: string
  /** Field shown as the record's name in lists and pickers. */
  title: string
  fields: Field[]
  /** The only fields the publisher may copy out. Anything not listed stays private. */
  publicFields: string[]
  /** Records of this kind get no page and no state of their own; they follow the record they belong to. */
  follows?: string
  upload?: CollectionConfig['upload']
  hooks?: CollectionConfig['hooks']
  columns?: string[]
}

const baseBefore = (d: EntityDef): Field[] => [
  { type: 'row', fields: [
    text('uid', { unique: true, index: true, admin: { readOnly: true, width: '34%', description: 'Permanent ID. Set once.' } }),
    text('slug', { index: true, admin: { width: '33%', description: 'Address. Editable; old addresses go in Aliases.' } }),
    pick('state', STATES, { defaultValue: 'draft', required: true, index: true, admin: { width: '33%' } }),
  ] },
]

const baseAfter = (): Field[] => [
  { type: 'collapsible', label: 'Publication', admin: { initCollapsed: true }, fields: [
    { type: 'row', fields: [
      { name: 'publishAt', type: 'date', admin: { width: '33%', date: { pickerAppearance: 'dayAndTime' }, description: 'For Scheduled. UTC.' } },
      { name: 'hideAt', type: 'date', admin: { width: '33%', date: { pickerAppearance: 'dayAndTime' }, description: 'Comes down at this time.' } },
      num('revision', { defaultValue: 1, admin: { readOnly: true, width: '17%' } }),
      num('approvedRevision', { admin: { width: '17%', description: 'The revision that was cleared.' } }),
    ] },
    { name: 'aliases', type: 'array', labels: { singular: 'Alias', plural: 'Aliases' }, fields: [
      { type: 'row', fields: [text('alias', { required: true }), pick('kind', ['former-slug', 'spelling', 'working-title', 'nickname'], { defaultValue: 'spelling' }), flag('publicOk')] },
    ] },
    rel('sources', 'sources', { hasMany: true, admin: { description: 'Evidence for what this record says.' } }),
    privately(long('privateNotes')),
    flag('fixture', { index: true, admin: { description: `${FIXTURE_LABEL}. Test material. A production build refuses it.` } }),
  ] },
]

export function entity(d: EntityDef): CollectionConfig {
  return {
    slug: d.slug,
    labels: { singular: d.singular, plural: d.plural },
    admin: { group: d.group, useAsTitle: d.title, defaultColumns: d.columns ?? [d.title, 'state', 'uid', 'updatedAt'], listSearchableFields: [d.title, 'uid', 'slug'] },
    // Nobody reads or writes without signing in. There is no public API.
    access: { read: ({ req }) => !!req.user, create: ({ req }) => !!req.user, update: ({ req }) => !!req.user, delete: ({ req }) => !!req.user },
    versions: { maxPerDoc: 40 },
    upload: d.upload,
    custom: { prefix: d.prefix, publicFields: d.publicFields, follows: d.follows },
    fields: [...baseBefore(d), ...d.fields, ...baseAfter()],
    hooks: {
      ...d.hooks,
      beforeValidate: [
        ({ data, operation, originalDoc }) => {
          if (!data) return data
          if (operation === 'create') data.uid = data.uid && String(data.uid).startsWith(d.prefix + '_') ? data.uid : newUid(d.prefix)
          else if (originalDoc?.uid) data.uid = originalDoc.uid // immutable
          const title = data[d.title] ?? originalDoc?.[d.title]
          if (!data.slug && !originalDoc?.slug && typeof title === 'string' && title) data.slug = slugify(title)
          return data
        },
        ...(d.hooks?.beforeValidate ?? []),
      ],
      beforeChange: [
        ({ data, operation, originalDoc }) => {
          if (operation === 'update') {
            data.revision = (originalDoc?.revision ?? 1) + 1
            // an address that has been public is kept as an alias so old links can be redirected
            if (originalDoc?.slug && data.slug && data.slug !== originalDoc.slug && ['public', 'hidden', 'withdrawn'].includes(originalDoc.state)) {
              const list = Array.isArray(data.aliases) ? data.aliases : (originalDoc.aliases ?? [])
              if (!list.some((a: { alias?: string }) => a.alias === originalDoc.slug)) data.aliases = [...list, { alias: originalDoc.slug, kind: 'former-slug', publicOk: true }]
            }
          } else data.revision = 1
          if (data.state === 'scheduled' && !(data.publishAt ?? originalDoc?.publishAt)) throw new Error('A scheduled record needs a publication time.')
          return data
        },
        ...(d.hooks?.beforeChange ?? []),
      ],
    },
  }
}
