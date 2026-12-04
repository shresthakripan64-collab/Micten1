import { useEffect, useState } from 'react'
import { supabase, q, money, STATUSES } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { B, Card, F, Tag, inp } from '../ui'

const useQ = (fn, dep = []) => { const [d, setD] = useState(null), [n, setN] = useState(0); useEffect(() => { fn().then(setD) }, [...dep, n]); return [d, () => setN(x => x + 1)] }
const tone = s => ({ Completed: 'green', Accepted: 'green', 'In Progress': 'amber', Pending: 'amber', Rejected: 'red', Cancelled: 'red' }[s])
async function setStatus(b, status, reload) {
  let amount = b.amount
  if (status === 'Completed') { const v = prompt('Total service amount (NPR)'); if (!v || isNaN(v) || +v <= 0) return; amount = +v }
  const { error } = await supabase.from('bookings').update({ status, amount }).eq('id', b.id); if (error) alert(error.message); reload()
}
const H = ({ children }) => <h2 className="mb-3 mt-8 font-display text-xl font-bold">{children}</h2>
const Stat = ({ n, l }) => <Card><div className="font-display text-3xl font-extrabold">{n}</div><div className="text-sm text-slate-600">{l}</div></Card>

export default function Dashboard({ go }) {
  const { profile, ready } = useAuth()
  if (!ready) return <p className="p-8">Loading…</p>
  if (!profile) return <section className="mx-auto max-w-xl p-8"><p>Please <a className="text-volt underline" href="#login">log in</a> to see your dashboard.</p></section>
  return <section className="mx-auto max-w-6xl px-5 py-10"><div className="flex items-center justify-between"><h1 className="font-display text-3xl font-extrabold capitalize">{profile.role} dashboard</h1>
    <button className={B.o} onClick={async () => { await supabase.auth.signOut(); go('home') }}>Log out</button></div>
    {profile.role === 'customer' ? <Customer p={profile} /> : profile.role === 'technician' ? <Technician p={profile} /> : <Admin />}</section>
}

function Customer({ p }) {
  const [rows, reload] = useQ(() => q(supabase.from('bookings').select('*, technicians(full_name,phone), services(name), reviews(id)').order('created_at', { ascending: false })))
  const [info, setInfo] = useState({ full_name: p.full_name, phone: p.phone || '', address: p.address || '' }), [msg, setMsg] = useState('')
  const review = async b => { const r = +prompt('Rating 1-5'); if (!(r >= 1 && r <= 5)) return; const comment = prompt('Comment (optional)') || null
    const { error } = await supabase.from('reviews').insert({ booking_id: b.id, customer_id: p.id, technician_id: b.technician_id, rating: r, comment }); error ? alert(error.message) : reload() }
  return <><H>My bookings</H>{!rows ? 'Loading…' : !rows.length ? <p>No bookings yet. <a className="text-volt underline" href="#find">Find a technician</a>.</p> :
    <div className="grid gap-3">{rows.map(b => { const rv = Array.isArray(b.reviews) ? b.reviews[0] : b.reviews; return <Card key={b.id}><div className="flex flex-wrap items-center gap-2"><b>{b.code}</b><Tag tone={tone(b.status)}>{b.status}</Tag><span className="text-sm text-slate-600">{b.services?.name} · {b.technicians?.full_name} · {b.preferred_date}</span></div>
      <p className="mt-1 text-sm">{b.problem}</p><div className="mt-2 flex gap-2">{b.status === 'Pending' && <button className={B.d + ' text-sm'} onClick={() => setStatus(b, 'Cancelled', reload)}>Cancel request</button>}
        {b.status === 'Completed' && !rv && <button className={B.b + ' text-sm'} onClick={() => review(b)}>Rate and review</button>}{rv && <Tag tone="green">Reviewed</Tag>}</div></Card> })}</div>}
    <H>Personal information</H><Card><form onSubmit={async e => { e.preventDefault(); const { error } = await supabase.from('profiles').update(info).eq('id', p.id); setMsg(error ? error.message : 'Saved.') }}>
      {[['full_name', 'Full name'], ['phone', 'Phone'], ['address', 'Address']].map(([k, l]) => <F key={k} label={l}><input className={inp} value={info[k]} onChange={e => setInfo({ ...info, [k]: e.target.value })} /></F>)}<button className={B.b + ' mt-3'}>Save</button> {msg}</form></Card></>
}

function Technician({ p }) {
  const [me, rm] = useQ(() => supabase.from('technicians').select('*').eq('profile_id', p.id).single().then(r => r.data))
  const [rows, reload] = useQ(() => q(supabase.from('bookings').select('*, services(name)').order('created_at', { ascending: false })))
  const [earn] = useQ(() => q(supabase.from('commission_transactions').select('*').order('created_at', { ascending: false })))
  const [f, setF] = useState(null), [msg, setMsg] = useState('')
  useEffect(() => { if (me) setF({ full_name: me.full_name, phone: me.phone || '', location: me.location || '', skills: me.skills || '', experience_years: me.experience_years ?? '', bio: me.bio || '', availability: me.availability === 'Pending verification' ? 'Available' : me.availability }) }, [me])
  if (!me || !f) return <p className="mt-6">Loading…</p>
  const gross = (earn || []).reduce((a, x) => a + +x.service_amount, 0), com = (earn || []).reduce((a, x) => a + +x.commission_amount, 0)
  const save = async e => { e.preventDefault(); const { error } = await supabase.from('technicians').update({ ...f, experience_years: f.experience_years === '' ? null : +f.experience_years }).eq('id', me.id); setMsg(error ? error.message : 'Saved.'); rm() }
  const photo = async e => { const file = e.target.files[0]; if (!file) return; const path = `${p.id}/avatar.${file.name.split('.').pop()}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true }); if (error) return setMsg(error.message)
    await supabase.from('technicians').update({ photo_url: supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?t=' + Date.now() }).eq('id', me.id); rm() }
  const acts = { Pending: [['Accepted', 'Accept', 'b'], ['Rejected', 'Reject', 'd']], Accepted: [['In Progress', 'Start job', 'b']], 'In Progress': [['Completed', 'Mark completed', 'p']] }
  return <><p className="mt-2">{me.status === 'approved' ? <Tag tone="green">Verified by Micten</Tag> : <Tag tone="amber">Awaiting admin approval</Tag>}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-3"><Stat n={money(gross)} l="Total service amount" /><Stat n={'−' + money(com)} l="Micten commission deducted" /><Stat n={money(gross - com)} l="Your earnings" /></div>
    <H>Job requests</H>{!rows ? 'Loading…' : !rows.length ? <p>No requests yet.</p> : <div className="grid gap-3">{rows.map(b => <Card key={b.id}><div className="flex flex-wrap items-center gap-2"><b>{b.code}</b><Tag tone={tone(b.status)}>{b.status}</Tag><span className="text-sm text-slate-600">{b.services?.name} · {b.preferred_date} {b.preferred_time}</span></div>
      <p className="mt-1 text-sm">{b.problem} — {b.location}</p>{['Accepted', 'In Progress', 'Completed'].includes(b.status) && <p className="text-sm">Customer: {b.customer_name} · <a className="text-volt underline" href={'tel:' + b.customer_phone}>{b.customer_phone}</a></p>}
      <div className="mt-2 flex gap-2">{(acts[b.status] || []).map(([s, l, k]) => <button key={s} className={B[k] + ' text-sm'} onClick={() => setStatus(b, s, reload)}>{l}</button>)}</div></Card>)}</div>}
    <H>Transactions</H><Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th>Date</th><th>Amount</th><th>Rate</th><th>Commission</th><th>You earn</th></tr></thead><tbody>{(earn || []).map(x => <tr key={x.id}><td>{x.created_at.slice(0, 10)}</td><td>{money(x.service_amount)}</td><td>{x.commission_rate}%</td><td>{money(x.commission_amount)}</td><td>{money(x.technician_earnings)}</td></tr>)}</tbody></table></Card>
    <H>My profile</H><Card><form onSubmit={save}>{[['full_name', 'Full name'], ['phone', 'Phone'], ['location', 'Location'], ['skills', 'Skills'], ['experience_years', 'Years of experience']].map(([k, l]) => <F key={k} label={l}><input className={inp} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></F>)}
      <F label="Availability"><select className={inp} value={f.availability} onChange={e => setF({ ...f, availability: e.target.value })}><option>Available</option><option>Busy</option><option>Unavailable</option></select></F>
      <F label="Short description"><textarea className={inp} rows={3} value={f.bio} onChange={e => setF({ ...f, bio: e.target.value })} /></F><F label="Profile picture"><input type="file" accept="image/*" onChange={photo} /></F>
      <button className={B.b + ' mt-3'}>Save profile</button> {msg}</form></Card></>
}

function Admin() {
  const [d, reload] = useQ(async () => { const c = t => supabase.from(t).select('*', { count: 'exact', head: true })
    const [cu, te, bk, tx, tech, bks, svc, set, msgs] = await Promise.all([c('customers'), c('technicians'), c('bookings'), q(supabase.from('commission_transactions').select('service_amount,commission_amount,technician_earnings')),
      q(supabase.from('technicians').select('*').order('created_at')), q(supabase.from('bookings').select('*, technicians(full_name), services(name)').order('created_at', { ascending: false })), q(supabase.from('services').select('*').order('id')),
      q(supabase.from('admin_settings').select('*')), q(supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(20))])
    return { cu: cu.count, te: te.count, bk: bk.count, tx, tech, bks, svc, rate: set.find(s => s.key === 'commission_rate')?.value ?? '10', msgs } })
  if (!d) return <p className="mt-6">Loading…</p>
  const rev = d.tx.reduce((a, x) => a + +x.commission_amount, 0), up = async (t, id, patch) => { const { error } = await supabase.from(t).update(patch).eq('id', id); if (error) alert(error.message); reload() }
  return <><div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6"><Stat n={d.cu} l="Customers" /><Stat n={d.te} l="Technicians" /><Stat n={d.tech.filter(t => t.status === 'pending' && !t.is_sample).length} l="Pending approvals" /><Stat n={d.bk} l="Bookings" /><Stat n={d.bks.filter(b => b.status === 'Completed').length} l="Completed" /><Stat n={money(rev)} l="Platform revenue" /></div>
    <H>Commission</H><Card><F label="Default commission rate (%)"><input className={inp + ' max-w-[120px]'} type="number" min="0" max="100" defaultValue={d.rate} onBlur={async e => { await supabase.from('admin_settings').upsert({ key: 'commission_rate', value: e.target.value }); reload() }} /></F>
      <p className="mt-3 text-sm text-slate-600">Optional rate per service (blank uses the default):</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{d.svc.map(s => <label key={s.id} className="flex items-center justify-between gap-2 text-sm">{s.name}<input className={inp + ' max-w-[90px]'} type="number" min="0" max="100" placeholder={d.rate} defaultValue={s.commission_rate ?? ''} onBlur={e => up('services', s.id, { commission_rate: e.target.value === '' ? null : +e.target.value })} /></label>)}</div></Card>
    <H>Technicians</H><Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th>Name</th><th>Phone</th><th>Status</th><th>Availability</th><th></th></tr></thead><tbody>{d.tech.map(t => <tr key={t.id} className="border-t"><td>{t.full_name}{t.is_sample && <Tag> sample</Tag>}</td><td>{t.phone}</td><td><Tag tone={tone(t.status === 'approved' ? 'Completed' : t.status === 'rejected' ? 'Rejected' : 'Pending')}>{t.status}</Tag></td>
      <td><select className={inp} value={t.availability} onChange={e => up('technicians', t.id, { availability: e.target.value })}>{['Pending verification', 'Available', 'Busy', 'Unavailable'].map(a => <option key={a}>{a}</option>)}</select></td>
      <td className="whitespace-nowrap"><button className={B.b + ' text-sm'} onClick={() => up('technicians', t.id, { status: 'approved', availability: t.availability === 'Pending verification' ? 'Available' : t.availability })}>Approve</button> <button className={B.d + ' text-sm'} onClick={() => up('technicians', t.id, { status: 'rejected' })}>Reject</button></td></tr>)}</tbody></table></Card>
    <H>Bookings</H><Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th>ID</th><th>Service</th><th>Technician</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{d.bks.map(b => <tr key={b.id} className="border-t"><td>{b.code}</td><td>{b.services?.name}</td><td>{b.technicians?.full_name}</td><td>{b.preferred_date}</td><td>{b.amount ? money(b.amount) : '–'}</td>
      <td><select className={inp} value={b.status} onChange={e => setStatus(b, e.target.value, reload)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></Card>
    <H>Contact messages</H><div className="grid gap-2">{d.msgs.map(m => <Card key={m.id}><b>{m.name}</b> · {m.email} · {m.phone}<p className="text-sm">{m.message}</p></Card>)}{!d.msgs.length && <p>No messages.</p>}</div></>
}
