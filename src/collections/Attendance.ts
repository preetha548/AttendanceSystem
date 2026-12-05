import type { Access, CollectionConfig } from 'payload'

const staff: Access = ({ req }) => req.user?.collection === 'admins'
const access = { create: staff, read: staff, update: staff, delete: () => false }
export const Team = {
  slug: 'team',
  access,
  admin: { useAsTitle: 'name', group: 'Attendance' },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    { name: 'department', type: 'text', required: true, maxLength: 80 },
  ],
} satisfies CollectionConfig

export const Attendance = {
  slug: 'attendance',
  access,
  admin: { group: 'Attendance' },
  indexes: [{ fields: ['member', 'day'], unique: true }],
  fields: [
    { name: 'member', type: 'relationship', relationTo: 'team', required: true },
    { name: 'day', type: 'text', required: true, index: true, validate: (value: unknown) => validDay(value) || 'Enter a valid date (YYYY-MM-DD).' },
    { name: 'status', type: 'select', required: true, options: ['Present', 'Late', 'Absent', 'On leave'] },
  ],
} satisfies CollectionConfig

export function validDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}
