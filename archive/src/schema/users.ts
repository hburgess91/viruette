import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'Publishing' },
  auth: { maxLoginAttempts: 8, lockTime: 10 * 60 * 1000 },
  access: { read: ({ req }) => !!req.user, create: ({ req }) => !!req.user, update: ({ req }) => !!req.user, delete: ({ req }) => !!req.user },
  fields: [{ name: 'name', type: 'text' }, { name: 'role', type: 'select', options: ['editor', 'reviewer', 'publisher'], defaultValue: 'editor', required: true }],
}
