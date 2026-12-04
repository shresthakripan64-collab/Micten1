import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { B, Card, F, inp, Notice } from '../ui'

const Wrap = ({ title, children }) => <section className="mx-auto max-w-xl px-5 py-12"><h1 className="mb-4 font-display text-3xl font-extrabold">{title}</h1><Card>{children}</Card></section>

export function Login({ go }) {
  const [e, setE] = useState({ email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async ev => { ev.preventDefault(); if (!supabase) return setErr('Supabase is not configured.'); setBusy(true)
    const { error } = await supabase.auth.signInWithPassword(e); setBusy(false); error ? setErr(error.message) : go('dashboard') }
  return <Wrap title="Login"><form onSubmit={submit}><F label="Email"><input className={inp} type="email" required value={e.email} onChange={x => setE({ ...e, email: x.target.value })} /></F>
    <F label="Password"><input className={inp} type="password" required value={e.password} onChange={x => setE({ ...e, password: x.target.value })} /></F>
    {err && <p className="mt-2 text-sm text-red-600" role="alert">{err}</p>}<button className={B.p + ' mt-4 w-full'} disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button></form>
    <p className="mt-4 text-sm">New here? <a className="text-volt underline" href="#register">Register as a customer</a> or <a className="text-volt underline" href="#join">join as a technician</a>.</p></Wrap>
}

export function Register({ role, services, go }) {
  const tech = role === 'technician', [v, setV] = useState({ full_name: '', phone: '', email: '', password: '', address: '', skills: '', experience: '', bio: '' }), [ids, setIds] = useState([]), [err, setErr] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false)
  const set = k => e => setV({ ...v, [k]: e.target.value })
  const submit = async ev => { ev.preventDefault(); setErr('')
    if (!supabase) return setErr('Supabase is not configured.')
    if (!/^\d{10}$/.test(v.phone)) return setErr('Enter a 10-digit phone number.')
    if (v.password.length < 8) return setErr('Password must be at least 8 characters.')
    if (tech && !ids.length) return setErr('Select at least one service category.')
    setBusy(true)
    const { email, password, ...data } = v
    const { data: r, error } = await supabase.auth.signUp({ email, password, options: { data: { ...data, role, service_ids: ids } } }); setBusy(false)
    if (error) return setErr(error.message); r.session ? go('dashboard') : setDone(true) }
  if (done) return <Wrap title="Check your email"><p>We sent a confirmation link to {v.email}. Confirm it, then <a className="text-volt underline" href="#login">log in</a>.{tech && ' Your profile appears as verified only after Micten approves it.'}</p></Wrap>
  return <Wrap title={tech ? 'Become a Technician' : 'Create a customer account'}><form onSubmit={submit}>
    <F label="Full name"><input className={inp} required value={v.full_name} onChange={set('full_name')} /></F>
    <F label="Phone number"><input className={inp} required inputMode="numeric" maxLength={10} value={v.phone} onChange={set('phone')} /></F>
    <F label="Email"><input className={inp} type="email" required value={v.email} onChange={set('email')} /></F>
    <F label="Password"><input className={inp} type="password" required minLength={8} value={v.password} onChange={set('password')} /></F>
    <F label={tech ? 'Address / location' : 'Location / address'}><input className={inp} required value={v.address} onChange={set('address')} /></F>
    {tech && <><F label="Technical skills"><input className={inp} required value={v.skills} onChange={set('skills')} /></F>
      <F label="Years of experience"><input className={inp} type="number" min="0" max="60" required value={v.experience} onChange={set('experience')} /></F>
      <F label="Service categories"><div className="grid gap-1">{services.map(s => <label key={s.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ids.includes(s.id)} onChange={e => setIds(e.target.checked ? [...ids, s.id] : ids.filter(i => i !== s.id))} />{s.name}</label>)}</div></F>
      <F label="Short professional description"><textarea className={inp} rows={3} required value={v.bio} onChange={set('bio')} /></F>
      <Notice>Add your profile picture from your dashboard after logging in.</Notice></>}
    {err && <p className="mt-2 text-sm text-red-600" role="alert">{err}</p>}<button className={B.p + ' mt-4 w-full'} disabled={busy}>{busy ? 'Creating…' : 'Register'}</button></form></Wrap>
}

export function BookingModal({ tech, services, onClose, go }) {
  const { profile } = useAuth(), [v, setV] = useState({ service_id: '', problem: '', location: '', preferred_date: '', preferred_time: '', technician_id: tech.id || '' }), [techs, setTechs] = useState(null), [err, setErr] = useState(''), [code, setCode] = useState('')
  const [name, setName] = useState(profile?.full_name || ''), [phone, setPhone] = useState(profile?.phone || '')
  useState(() => { if (supabase && !tech.id) supabase.from('technicians').select('id,full_name').then(({ data }) => setTechs(data || [])) })
  const set = k => e => setV({ ...v, [k]: e.target.value })
  const submit = async e => { e.preventDefault(); setErr('')
    const { data, error } = await supabase.from('bookings').insert({ ...v, service_id: v.service_id || null, customer_id: profile.id, customer_name: name, customer_phone: phone }).select('code').single()
    error ? setErr(error.message) : setCode(data.code) }
  const shell = c => <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-lg rounded-2xl bg-white p-6">{c}</div></div>
  if (!profile || profile.role !== 'customer') return shell(<><h2 className="font-display text-xl font-bold">Login to book</h2><p className="my-3">Please log in or register with a customer account to book a technician.</p><div className="flex gap-2"><button className={B.p} onClick={() => { onClose(); go('login') }}>Login</button><button className={B.o} onClick={() => { onClose(); go('register') }}>Register</button><button className={B.o} onClick={onClose}>Close</button></div></>)
  if (code) return shell(<><h2 className="font-display text-xl font-bold">Request sent</h2><p className="my-3">Your booking ID is <b>{code}</b>. Track it in your dashboard.</p><button className={B.p} onClick={() => { onClose(); go('dashboard') }}>Go to dashboard</button></>)
  return shell(<form onSubmit={submit}><h2 className="font-display text-xl font-bold">Book {tech.full_name || 'a technician'}</h2>
    <F label="Your name"><input className={inp} required value={name} onChange={e => setName(e.target.value)} /></F><F label="Contact number"><input className={inp} required value={phone} onChange={e => setPhone(e.target.value)} /></F>
    {!tech.id && <F label="Technician"><select className={inp} required value={v.technician_id} onChange={set('technician_id')}><option value="">Select</option>{(techs || []).map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></F>}
    <F label="Service category"><select className={inp} required value={v.service_id} onChange={set('service_id')}><option value="">Select</option>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></F>
    <F label="Problem description"><textarea className={inp} rows={3} required minLength={10} value={v.problem} onChange={set('problem')} /></F>
    <F label="Service location"><input className={inp} required value={v.location} onChange={set('location')} /></F>
    <div className="grid grid-cols-2 gap-3"><F label="Preferred date"><input className={inp} type="date" required min={new Date().toISOString().slice(0, 10)} value={v.preferred_date} onChange={set('preferred_date')} /></F><F label="Preferred time"><input className={inp} type="time" required value={v.preferred_time} onChange={set('preferred_time')} /></F></div>
    {err && <p className="mt-2 text-sm text-red-600" role="alert">{err}</p>}<div className="mt-4 flex gap-2"><button className={B.p}>Submit request</button><button type="button" className={B.o} onClick={onClose}>Cancel</button></div></form>)
}
