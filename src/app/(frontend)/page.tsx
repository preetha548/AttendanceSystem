import Dashboard from './dashboard'
import { workspace } from './workspace'

export default async function HomePage() {
  const session = await workspace()
  const team = session ? (await session.payload.find({ collection: 'team', user: session.user, overrideAccess: false, pagination: false, sort: 'name' })).docs : null
  return <Dashboard team={team} today={new Date().toISOString().slice(0, 10)} />
}
