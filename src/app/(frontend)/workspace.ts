import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function workspace() {
  const requestHeaders = await headers()
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: requestHeaders })
  return user?.collection === 'admins' ? { payload, user } : null
}
