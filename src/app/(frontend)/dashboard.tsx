'use client'

import { useEffect, useState } from 'react'
import { mark, readDay } from './actions'
import type { Team } from '@/payload-types'

const statuses = ['Present', 'Late', 'Absent', 'On leave']
const colors = ['bg-emerald-100 text-emerald-800', 'bg-amber-100 text-amber-900', 'bg-rose-100 text-rose-800', 'bg-violet-100 text-violet-800']
const sample = [
  ['Amelia Brooks','Design','Present'], ['Ben Carter','Engineering','Late'], ['Chloe Davis','Operations','Present'],
  ['Daniel Ellis','Engineering','Absent'], ['Eva Flores','People','On leave'], ['Finn Gray','Design','Present'],
  ['Grace Hall','Operations','Present'], ['Hugo Ito','Engineering','Present'],
].map(([name, department, status], index) => ({ id: index, name, department, status }))
const control = 'min-h-11 rounded-xl border border-[#dbe4de] bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700'
const paths: Record<string,string> = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  calendar:'M4 6h16v15H4zM4 10h16M8 3v5m8-5v5',
  people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm4-4a4 4 0 0 1 0 8',
  check:'m4 12 5 5L20 6', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zm-10-5v5l3 2',
  cross:'m6 6 12 12M18 6 6 18', leave:'M3 7h18v14H3zM8 7V3h8v4M3 13h18',
  search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-2 4 6 6',
}
function Icon({name, size = 20}: {name: string; size?: number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

export default function Dashboard({ team, today }: { team: Team[] | null; today: string }) {
  const demo = team === null
  const roster = team ?? sample
  const [view, setView] = useState('Overview')
  const [day, setDay] = useState(today)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All statuses')
  const [byDay, setByDay] = useState<Record<string, Record<string,string>>>(() => demo ? { [today]: Object.fromEntries(sample.map(p => [p.id,p.status])) } : {})
  const [loading, setLoading] = useState(!demo)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => {
    if (demo) return
    let ignore = false
    readDay(day).then(result => {
      if (ignore) return
      if (result.entries) setByDay(prev => ({ ...prev, [day]: result.entries! }))
      else setMessage(result.error ?? 'Unable to load attendance.')
    }).catch(() => { if (!ignore) setMessage('Unable to load attendance.') }).finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [day, demo, reload])
  const entries = byDay[day] ?? {}
  const counts = statuses.map(status => roster.filter(p => entries[p.id] === status).length)
  const marked = counts.reduce((a,b) => a+b, 0)
  const rate = roster.length ? Math.round((counts[0]+counts[1])*100/roster.length) : 0
  const rows = roster.filter(p => `${p.name} ${p.department}`.toLowerCase().includes(search.trim().toLowerCase()) && (view === 'Team' || filter === 'All statuses' || (entries[p.id] ?? 'Unmarked') === filter))
  const label = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric', timeZone:'UTC' })
  async function change(id: Team['id'] | number, status: string) {
    setMessage('')
    if (!demo) {
      setBusy(true)
      try {
        const result = await mark(day, id as Team['id'], status)
        if (result.error) { setMessage(result.error); return }
      } catch { setMessage('Could not save attendance. Please try again.'); return }
      finally { setBusy(false) }
    }
    setByDay(prev => ({ ...prev, [day]: { ...prev[day], [id]: status } }))
    setMessage(demo ? 'Updated for this demo session.' : 'Attendance saved.')
  }
  return <div className="min-h-screen bg-[#f5f8f5] text-[#172d24]">
    <div className="mx-auto grid min-h-screen max-w-[1680px] lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="flex flex-col border-b border-[#dce6df] bg-white px-5 py-6 lg:border-r lg:border-b-0">
        <div className="flex items-center gap-3 px-2"><span className="grid size-10 place-items-center rounded-xl bg-[#174a38] text-white"><Icon name="check" size={24}/></span><div className="text-xl font-bold tracking-tight">Daymark<span className="text-emerald-700">.</span><p className="text-sm font-medium tracking-normal text-[#4c6558]">Attendance cloud</p></div></div>
        <p className="mt-10 mb-2 px-2 text-xs font-bold tracking-[.16em] text-[#4c6558] uppercase">Workspace</p>
        <nav aria-label="Workspace" className="flex flex-wrap gap-1 lg:flex-col">{[['Overview','grid'],['Attendance','calendar'],['Team','people']].map(([title, icon]) => <button key={title} aria-current={view === title ? 'page' : undefined} onClick={() => { setView(title); setSearch(''); setFilter('All statuses') }} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-700 ${view === title ? 'bg-[#e4f2e8] text-[#174a38]' : 'text-[#4c6558] hover:bg-[#f2f6f2]'}`}><Icon name={icon}/>{title}</button>)}</nav>
        <div className="mt-6 border-t border-[#dce6df] pt-4 lg:mt-auto"><a href="/admin" className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-700"><span className="size-2 rounded-full bg-emerald-600" />{demo ? 'Staff sign in ↗' : 'Manage workspace ↗'}</a></div>
      </aside>
      <main className="min-w-0">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-[#dce6df] bg-white px-5 text-sm font-semibold sm:px-9"><span className="text-[#4c6558]">Workspace <span className="mx-2">/</span> <span className="text-[#172d24]">{view}</span></span><span className="rounded-full bg-[#eaf3ec] px-3 py-1 text-[#285541]">{demo ? 'Demo workspace' : 'Staff workspace'}</span></header>
        <div className="mx-auto max-w-7xl space-y-6 px-5 py-7 sm:px-9">
          <section className="relative isolate overflow-hidden rounded-3xl bg-[#123f31] p-6 text-white sm:p-9">
            <svg aria-hidden="true" viewBox="0 0 430 250" className="pointer-events-none absolute right-0 bottom-0 -z-10 h-full max-w-[65%] text-[#75bc94]" fill="none" opacity=".42"><defs><pattern id="lines" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0v22" stroke="currentColor" opacity=".36"/></pattern></defs><path fill="url(#lines)" d="M40 0h390v250H40z"/>{[55,80,105,130,155,180].map(r => <circle key={r} cx="334" cy="145" r={r} stroke="currentColor"/>)}<path d="m195 177 60-43 28 18 47-58 25 13 57-51" stroke="#b0e3bc" strokeWidth="3"/><circle cx="330" cy="94" r="6" fill="#b0e3bc"/></svg>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#c3e7ce]"><Icon name="calendar" size={16}/>{label}</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">{view === 'Overview' ? 'Attendance overview' : view === 'Team' ? 'Team directory' : 'Daily attendance'}</h1>
            <p className="mt-3 max-w-md text-sm text-[#e1f2e6] sm:text-base">{demo ? 'Explore with sample records. Demo changes stay in this session.' : 'Track who’s here, who’s away, and what still needs to be marked.'}</p>
          </section>
          {view !== 'Team' && <section aria-label="Daily metrics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">{statuses.map((status,i) => <div key={status} className="rounded-2xl border border-[#dce6df] bg-white p-4 sm:p-5"><span className={`grid size-10 place-items-center rounded-xl ${colors[i]}`}><Icon name={['check','clock','cross','leave'][i]}/></span><p className="mt-3 text-sm font-semibold text-[#4c6558]">{status}</p><p className="mt-1 text-3xl font-bold tabular-nums">{loading ? '—' : counts[i]}</p></div>)}</section>}
          {view === 'Overview' && <section className="rounded-2xl border border-[#dce6df] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold">Attendance rate</h2><p className="mt-1 text-sm text-[#4c6558]">{loading ? 'Loading daily records…' : `${marked} of ${roster.length} team members marked · Present and late count toward the rate`}</p></div><strong className="text-2xl text-[#174a38]">{loading ? '—' : `${rate}%`}</strong></div><progress aria-label="Attendance rate" value={loading ? undefined : rate} max="100" className="mt-4 h-3 w-full overflow-hidden rounded-full accent-[#29704f] [&::-webkit-progress-bar]:bg-[#e7efe8] [&::-webkit-progress-value]:bg-[#29704f]"/></section>}
          <section className="overflow-hidden rounded-2xl border border-[#dce6df] bg-white">
            <div className="flex flex-wrap items-start justify-between gap-4 p-5"><div><h2 className="text-xl font-bold">{view === 'Team' ? 'Team members' : 'Attendance records'}</h2><p className="mt-1 text-sm text-[#4c6558]">{view === 'Team' ? 'Browse the workspace roster.' : 'Choose a date to review or update attendance.'}</p></div>{view !== 'Team' && <input aria-label="Attendance date" className={control} type="date" value={day} disabled={busy} onChange={e => { if (e.target.value && e.target.value !== day) { setDay(e.target.value); setMessage(''); setLoading(!demo) } }} />}{view === 'Team' && !demo && <a className={`${control} flex items-center`} href="/admin/collections/team/create">Add team member ↗</a>}</div>
            <div className="flex flex-wrap gap-2 px-5 pb-4"><label className="relative flex min-w-0 items-center"><span className="pointer-events-none absolute left-3 text-[#4c6558]"><Icon name="search" size={17}/></span><input className={`${control} w-full pl-9`} aria-label="Search team" placeholder="Search team members" value={search} onChange={e => setSearch(e.target.value)} /></label>{view !== 'Team' && <select className={control} aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)}>{['All statuses',...statuses,'Unmarked'].map(s => <option key={s}>{s}</option>)}</select>}</div>
            {message && <div className="flex items-center gap-2 px-5 pb-3 text-sm"><p role="status">{message}</p>{message.includes('load') && <button className={control} onClick={() => { setMessage(''); setLoading(true); setReload(n => n+1) }}>Retry</button>}</div>}
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 bg-[#eef4ef] px-5 py-3 text-sm font-semibold text-[#4c6558]"><span>Team member</span><span>{view === 'Team' ? 'Department' : 'Status'}</span></div>
            {loading && view !== 'Team' ? <p className="p-6 text-sm" role="status">Loading attendance…</p> : rows.length ? rows.map((p,i) => { const status = entries[p.id] ?? 'Unmarked'; return <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-[#e8eee9] px-5 py-3 text-sm"><div className="flex min-w-0 items-center gap-3"><span className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold ${colors[i%4]}`}>{p.name.split(/\s+/).slice(0,2).map(n=>n[0]).join('')}</span><div className="min-w-0"><p className="break-words font-semibold">{p.name}</p>{view !== 'Team' && <p className="break-words text-[#4c6558]">{p.department}</p>}</div></div>{view === 'Team' ? <span className="max-w-28 break-words text-right text-[#4c6558] sm:max-w-48">{p.department}</span> : <select disabled={busy} className={`min-h-11 max-w-29 rounded-xl px-2 font-semibold focus-visible:outline-2 focus-visible:outline-emerald-700 ${colors[statuses.indexOf(status)] ?? 'bg-[#eef4ef] text-[#385748]'}`} aria-label={`Attendance for ${p.name}`} value={status} onChange={e => void change(p.id,e.target.value)}><option disabled>Unmarked</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>}</div> }) : <p className="p-6 text-sm text-[#4c6558]">{roster.length ? 'No team members match these filters.' : 'No team members yet. Add someone in the workspace admin to start tracking attendance.'}</p>}
          </section>
        </div>
      </main>
    </div>
  </div>
}
