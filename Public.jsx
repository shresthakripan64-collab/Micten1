import { useEffect, useState } from 'react'
import { Zap, Droplets, Shirt, Snowflake, Thermometer, Tv, Laptop, Wrench, Search, MapPin, Phone, Star } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { B, Card, F, Tag, inp, Notice } from '../ui'
const ICON = { Electrical: Zap, Plumbing: Droplets, Washing: Shirt, Air: Snowflake, Refrigerator: Thermometer, Television: Tv, Computer: Laptop }
const Ico = ({ name, ...p }) => { const I = ICON[name.split(' ')[0]] || Wrench; return <I {...p} /> }
const Heading = ({ children, sub }) => <div className="mb-6"><h2 className="font-display text-3xl font-extrabold">{children}</h2>{sub && <p className="mt-1 text-slate-600">{sub}</p>}</div>
const Section = ({ children }) => <section className="mx-auto max-w-6xl px-5 py-12">{children}</section>

export const Services = ({ services, go, setFilters }) => <Section><Heading sub="Choose a service to see available technicians.">Services</Heading>
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{services.map(s => <Card key={s.id}><div className="text-volt"><Ico name={s.name} /></div><h3 className="mt-2 font-bold">{s.name}</h3><p className="mb-3 text-sm text-slate-600">{s.description}</p>
    <button className={B.p} onClick={() => { setFilters({ q: s.name, loc: '' }); go('find') }}>Book Now</button></Card>)}</div></Section>

export function Home(P) {
  const [qq, setQ] = useState(''), [loc, setLoc] = useState('')
  return <>
    <section className="bg-navy text-white"><div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
      <h1 className="max-w-3xl font-display text-4xl font-extrabold md:text-5xl">Find Trusted Technicians. Get Your Problems Fixed.</h1>
      <p className="mt-4 max-w-2xl text-blue-100">From electrical repairs to washing machine servicing, Micten connects you with skilled technicians quickly and conveniently.</p>
      <form className="mt-8 grid max-w-3xl gap-2 rounded-2xl bg-white p-2 text-navy sm:grid-cols-[1fr_200px_auto]" onSubmit={e => { e.preventDefault(); P.setFilters({ q: qq, loc }); P.go('find') }}>
        <input className={inp} placeholder="What needs fixing? e.g. washing machine" value={qq} onChange={e => setQ(e.target.value)} aria-label="Search services" />
        <input className={inp} placeholder="Location" value={loc} onChange={e => setLoc(e.target.value)} aria-label="Location" />
        <button className={B.p}><Search size={18} />Find a Technician</button></form>
      <a href="#join" className={B.o + ' mt-4 !text-white'}>Become a Technician</a></div></section>
    <Section><Heading>Popular Services</Heading><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{P.services.slice(0, 8).map(s => <Card key={s.id}><div className="text-volt"><Ico name={s.name} size={28} /></div><h3 className="mt-2 font-bold">{s.name}</h3><p className="mb-3 text-sm text-slate-600">{s.description}</p>
      <button className={B.p} onClick={() => { P.setFilters({ q: s.name, loc: '' }); P.go('find') }}>Book Now</button></Card>)}</div></Section>
    <Section><Heading>How Micten Works</Heading><div className="grid gap-4 md:grid-cols-2">
      {[['For customers', ['Select the service you need', 'Find an available technician', 'View technician details and contact information', 'Submit a service request', 'Get the repair completed']], ['For technicians', ['Register on Micten', 'Create your technician profile', 'Add your skills and experience', 'Receive customer requests', 'Complete jobs and earn money']]].map(([t, s]) =>
        <Card key={t}><h3 className="font-display text-xl font-bold">{t}</h3><ol className="mt-3 list-decimal space-y-1 pl-5">{s.map(x => <li key={x}>{x}</li>)}</ol></Card>)}</div></Section>
    <Section><Heading>Why Choose Micten?</Heading><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{['Easy technician discovery', 'Convenient service booking', 'Skilled technicians', 'Transparent communication', 'Multiple technical services', 'Customer support'].map(x => <Card key={x} className="font-semibold">{x}</Card>)}</div></Section></>
}

export function Find({ filters, setFilters, onBook, services }) {
  const [techs, setT] = useState([]), [rate, setR] = useState({}), [loading, setL] = useState(true)
  const [f, setF] = useState({ q: filters.q, loc: filters.loc, svc: '', avail: false, exp: 0, sort: 'name' })
  useEffect(() => { if (!supabase) return setL(false); (async () => {
    setT(await q(supabase.from('technicians').select('*, technician_services(services(id,name))')))
    const rv = await q(supabase.from('reviews').select('technician_id,rating')), m = {}
    rv.forEach(r => { (m[r.technician_id] ||= []).push(r.rating) }); setR(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length }])))
    setL(false) })() }, [])
  const names = t => t.technician_services.map(x => x.services.name)
  const list = techs.filter(t => { const hay = (t.full_name + ' ' + names(t).join(' ') + ' ' + (t.skills || '')).toLowerCase()
    return (!f.q || hay.includes(f.q.toLowerCase())) && (!f.loc || (t.location || '').toLowerCase().includes(f.loc.toLowerCase())) && (!f.svc || t.technician_services.some(x => x.services.id == f.svc)) && (!f.avail || t.availability === 'Available') && (t.experience_years || 0) >= f.exp })
    .sort((a, b) => f.sort === 'rating' ? (rate[b.id]?.avg || 0) - (rate[a.id]?.avg || 0) : a.full_name.localeCompare(b.full_name))
  const set = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  return <Section><Heading sub="Search by name, service or location.">Find a Technician</Heading>
    <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      <input className={inp} placeholder="Name or service" value={f.q} onChange={set('q')} aria-label="Name or service" />
      <select className={inp} value={f.svc} onChange={set('svc')} aria-label="Service category"><option value="">All categories</option>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input className={inp} placeholder="Location" value={f.loc} onChange={set('loc')} aria-label="Location" />
      <select className={inp} value={f.exp} onChange={e => setF({ ...f, exp: +e.target.value })} aria-label="Experience"><option value={0}>Any experience</option><option value={3}>3+ years</option><option value={7}>7+ years</option></select>
      <select className={inp} value={f.sort} onChange={set('sort')} aria-label="Sort"><option value="name">Sort: name</option><option value="rating">Sort: rating</option></select>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.avail} onChange={set('avail')} />Available only</label></div>
    {loading ? <p>Loading technicians…</p> : !list.length ? <p className="text-slate-600">No technicians match your search yet.</p> :
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.map(t => <TechCard key={t.id} t={t} names={names(t)} rating={rate[t.id]} onBook={onBook} />)}</div>}</Section>
}
function TechCard({ t, names, rating, onBook }) {
  const [open, setOpen] = useState(false)
  return <Card><div className="flex items-center gap-3">
    {t.photo_url ? <img src={t.photo_url} alt="" className="h-14 w-14 rounded-full object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-full bg-volt text-lg font-bold text-white">{t.full_name.slice(0, 2).toUpperCase()}</div>}
    <div><h3 className="font-bold">{t.full_name}</h3>{t.status === 'approved' ? <Tag tone="green">Verified by Micten</Tag> : <Tag tone="amber">Pending verification</Tag>}{t.is_sample && <> <Tag>Sample profile</Tag></>}</div></div>
    <p className="mt-3 text-sm"><b>Expertise:</b> {names.join(', ') || t.skills || 'Not provided yet'}</p>
    <p className="flex items-center gap-1 text-sm text-slate-600"><MapPin size={14} />{t.location || 'Location not provided'} · {t.experience_years != null ? t.experience_years + ' yrs experience' : 'Experience not provided'}</p>
    <p className="text-sm text-slate-600">{t.availability}{rating && <span className="ml-2 inline-flex items-center gap-1"><Star size={14} className="fill-amber-400 text-amber-400" />{rating.avg.toFixed(1)} ({rating.n})</span>}</p>
    {open && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm">{t.bio || 'No biography yet.'}{t.skills && <><br /><b>Skills:</b> {t.skills}</>}</p>}
    <div className="mt-4 flex flex-wrap gap-2">{t.phone && <a className={B.o + ' !px-3 text-sm'} href={'tel:' + t.phone}><Phone size={14} />Contact</a>}
      <button className={B.o + ' !px-3 text-sm'} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'View Profile'}</button><button className={B.p + ' !px-3 text-sm'} onClick={() => onBook(t)}>Book Technician</button></div></Card>
}

export const About = () => <Section><Heading>About Micten</Heading><div className="max-w-3xl space-y-3 text-lg">
  <p>Micten is a technical service platform designed to make finding reliable technicians easier and more convenient. We connect customers with skilled service providers for electrical repairs, appliance maintenance, air conditioning services, plumbing, and other technical needs.</p>
  <p>Our goal is to create opportunities for technicians while helping customers find the right professional for their technical problems.</p></div>
  <div className="mt-8 grid gap-4 md:grid-cols-2">{[['Our Mission', 'Make reliable technical help easy to find and book.'], ['Our Vision', 'A trusted marketplace where skilled technicians grow their income.'], ['Our Business Model', 'Micten earns a commission on each completed service. The rate is set by the administrator and shown to technicians.'], ['Why We Started Micten', 'Finding a dependable technician is hard, and skilled technicians need a way to reach more customers.']].map(([a, b]) => <Card key={a}><h3 className="font-bold">{a}</h3><p className="text-slate-600">{b}</p></Card>)}</div></Section>

export function Contact() {
  const [m, setM] = useState({ name: '', email: '', phone: '', message: '' }), [msg, setMsg] = useState('')
  const send = async e => { e.preventDefault(); if (!supabase) return setMsg('Supabase is not configured.'); const { error } = await supabase.from('contact_messages').insert(m); setMsg(error ? error.message : 'Thank you. We will get back to you.'); if (!error) setM({ name: '', email: '', phone: '', message: '' }) }
  return <Section><Heading>Contact Us</Heading><div className="grid gap-6 md:grid-cols-2">
    <Card><h3 className="font-bold">Micten</h3><p>Email: <a className="text-volt underline" href="mailto:mictencustomerservice@gmail.com">mictencustomerservice@gmail.com</a></p><p>Phone: <a className="text-volt underline" href="tel:9762569169">9762569169</a></p></Card>
    <Card><form onSubmit={send}>{[['name', 'Name', 'text'], ['email', 'Email', 'email'], ['phone', 'Phone number', 'tel']].map(([k, l, t]) => <F key={k} label={l}><input className={inp} type={t} required={k !== 'phone'} value={m[k]} onChange={e => setM({ ...m, [k]: e.target.value })} /></F>)}
      <F label="Message"><textarea className={inp} rows={4} required value={m.message} onChange={e => setM({ ...m, message: e.target.value })} /></F><button className={B.p + ' mt-4'}>Submit</button>{msg && <p className="mt-2 text-sm" role="status">{msg}</p>}</form></Card></div></Section>
}
