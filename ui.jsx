export const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-volt'
const b = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition disabled:opacity-50 '
export const B = { p: b + 'bg-accent text-white hover:brightness-110', b: b + 'bg-volt text-white hover:brightness-110', o: b + 'border border-slate-300 hover:bg-slate-100', d: b + 'bg-red-600 text-white hover:brightness-110' }
export const Card = ({ children, className = '' }) => <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>
export const F = ({ label, children }) => <label className="mt-3 block text-sm font-semibold">{label}<div className="mt-1 font-normal">{children}</div></label>
export const Tag = ({ children, tone = 'slate' }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${{ slate: 'bg-slate-100 text-slate-600', green: 'bg-emerald-100 text-emerald-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700' }[tone]}`}>{children}</span>
export const Logo = ({ light }) => <span className={`flex items-center gap-2 font-display text-xl font-extrabold ${light ? 'text-white' : 'text-navy'}`}>
  <svg width="32" height="32" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#1F6BFF" /><path d="M23 5 11 22h8l-2 13 12-18h-8z" fill="#fff" /><circle cx="8" cy="9" r="2.6" fill="#9CC0FF" /><circle cx="33" cy="33" r="2.6" fill="#9CC0FF" /></svg>MICTEN</span>
export const Notice = ({ children }) => <p className="my-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{children}</p>
