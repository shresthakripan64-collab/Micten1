import { useEffect, useState } from 'react'
import { Menu, X, Mail, Phone } from 'lucide-react'
import { useAuth } from './lib/auth'
import { supabase, q } from './lib/supabase'
import { B, Logo, Notice } from './ui'
import { Home, Find, Services, About, Contact } from './pages/Public'
import { Login, Register, BookingModal } from './pages/Forms'
import Dashboard from './pages/Dashboards'

const LINKS = [['home', 'Home'], ['find', 'Find a Technician'], ['services', 'Services'], ['join', 'Become a Technician'], ['about', 'About Us'], ['contact', 'Contact']]
export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || 'home'), [open, setOpen] = useState(false), [booking, setBooking] = useState(null)
  const [filters, setFilters] = useState({ q: '', loc: '' }), [services, setServices] = useState([]), { profile } = useAuth()
  useEffect(() => { const f = () => { setRoute(location.hash.slice(1) || 'home'); setOpen(false); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { supabase && q(supabase.from('services').select('*').eq('active', true).order('id')).then(setServices) }, [])
  const go = r => { location.hash = r }
  const P = { go, services, filters, setFilters, onBook: setBooking }
  const page = { home: <Home {...P} />, find: <Find {...P} />, services: <Services {...P} />, about: <About />, contact: <Contact />, login: <Login go={go} />, register: <Register role="customer" services={services} go={go} />, join: <Register role="technician" services={services} go={go} />, dashboard: <Dashboard go={go} /> }[route] || <Home {...P} />
  return <div className="min-h-screen bg-white">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
      <a href="#home"><Logo /></a>
      <nav className={`${open ? 'absolute left-0 top-16 flex w-full flex-col bg-white p-4 shadow-lg' : 'hidden'} gap-1 lg:static lg:ml-4 lg:flex lg:w-auto lg:flex-row lg:p-0 lg:shadow-none`}>
        {LINKS.map(([r, l]) => <a key={r} href={'#' + r} className={`rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100 ${route === r ? 'text-volt' : ''}`}>{l}</a>)}
      </nav>
      <div className="flex-1" />
      <a href={profile ? '#dashboard' : '#login'} className="hidden text-sm font-semibold sm:block">{profile ? 'Dashboard' : 'Login / Register'}</a>
      <button className={B.p + ' !px-3 !py-1.5 text-sm'} onClick={() => setBooking({})}>Book Now</button>
      <button className="lg:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </div></header>
    {!supabase && <div className="mx-auto max-w-6xl px-5"><Notice>Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README). Login, booking and dashboards need it.</Notice></div>}
    <main>{page}</main>
    {booking && <BookingModal tech={booking} services={services} onClose={() => setBooking(null)} go={go} />}
    <footer className="mt-16 bg-navy text-blue-100"><div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
      <div><Logo light /><p className="mt-3 text-sm">Your Problem. Our Technician. One Solution.</p></div>
      <div><h3 className="mb-2 font-bold text-white">Quick links</h3>{LINKS.slice(0, 4).map(([r, l]) => <a key={r} className="block py-0.5 text-sm" href={'#' + r}>{l}</a>)}</div>
      <div><h3 className="mb-2 font-bold text-white">Popular services</h3>{services.slice(0, 4).map(s => <a key={s.id} className="block py-0.5 text-sm" href="#services">{s.name}</a>)}</div>
      <div><h3 className="mb-2 font-bold text-white">Contact</h3><a className="flex items-center gap-2 py-0.5 text-sm" href="mailto:mictencustomerservice@gmail.com"><Mail size={14} />mictencustomerservice@gmail.com</a><a className="flex items-center gap-2 py-0.5 text-sm" href="tel:9762569169"><Phone size={14} />9762569169</a>
        <p className="mt-3 text-xs">Privacy Policy and Terms: add your reviewed legal pages before launch. Add your social media links here.</p></div>
    </div><p className="border-t border-white/10 py-4 text-center text-xs">© 2026 Micten. All Rights Reserved.</p></footer>
  </div>
}
