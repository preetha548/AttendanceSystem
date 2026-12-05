'use server'

import { validDay } from '@/collections/Attendance'
import { workspace } from './workspace'
import type { Team } from '@/payload-types'

export async function readDay(day: string) {
  const session = await workspace()
  if (!session || !validDay(day)) return { error: 'Unable to load this date.' }
  try {
    const { docs } = await session.payload.find({ collection: 'attendance', user: session.user, overrideAccess: false, depth: 0, pagination: false, where: { day: { equals: day } } })
    return { entries: Object.fromEntries(docs.map(doc => [String(typeof doc.member === 'object' ? doc.member.id : doc.member), doc.status])) }
  } catch { return { error: 'Could not load attendance. Please try again.' } }
}

export async function mark(day: string, member: Team['id'], status: string) {
  const session = await workspace()
  if (!session || !validDay(day) || (typeof member !== 'string' && typeof member !== 'number') || (status !== 'Present' && status !== 'Late' && status !== 'Absent' && status !== 'On leave')) return { error: 'Invalid attendance entry or session.' }
  const { payload, user } = session
  const options = { user, overrideAccess: false as const }
  try {
    await payload.findByID({ ...options, collection: 'team', id: member })
    const { docs } = await payload.find({ ...options, collection: 'attendance', limit: 1, where: { member: { equals: member }, day: { equals: day } } })
    if (docs[0]) await payload.update({ ...options, collection: 'attendance', id: docs[0].id, data: { status } })
    else await payload.create({ ...options, collection: 'attendance', data: { day, member, status } })
    return { ok: true }
  } catch { return { error: 'Could not save attendance. Please try again.' } }
}
