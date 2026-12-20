// The few choices that belong to the building rather than to any one record.
import type { GlobalConfig } from 'payload'

export const FrontDesk: GlobalConfig = {
  slug: 'front-desk',
  label: 'Front desk and press kit',
  admin: { group: 'Publishing' },
  access: { read: ({ req }) => !!req.user, update: ({ req }) => !!req.user },
  fields: [
    { name: 'featuredRecording', type: 'relationship', relationTo: 'recordings', admin: { description: 'What the Play key on the front page plays. It must be public and have a stream grant, or the key falls back to the newest playable issued recording.' } },
    { name: 'homeAct', type: 'relationship', relationTo: 'acts' },
    { type: 'row', fields: [{ name: 'bookingContact', type: 'text', admin: { description: 'Public. Shown on the press kit.' } }, { name: 'pressContact', type: 'text' }, { name: 'mailingListUrl', type: 'text' }] },
    { name: 'bioShort', type: 'textarea', admin: { description: 'About 50 words. Written or approved by the band.' } },
    { name: 'bioLong', type: 'textarea', admin: { rows: 10, description: 'About 250 words. Written or approved by the band.' } },
    { name: 'liveClip', type: 'relationship', relationTo: 'films' },
    { name: 'links', type: 'array', fields: [{ type: 'row', fields: [{ name: 'label', type: 'text', required: true }, { name: 'url', type: 'text', required: true }] }] },
    { name: 'approved', type: 'checkbox', defaultValue: false, admin: { description: 'Nothing on this page is published until this is ticked.' } },
    { name: 'fixture', type: 'checkbox', defaultValue: false, admin: { description: 'DEVELOPMENT FIXTURE. A production build refuses it.' } },
  ],
}
