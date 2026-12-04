import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'
const Ctx = createContext({})
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null), [profile, setProfile] = useState(null), [ready, setReady] = useState(!supabase)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!supabase) return
    if (!session) { setProfile(null); setReady(true); return }
    supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => { setProfile(data); setReady(true) })
  }, [session])
  return <Ctx.Provider value={{ session, profile, ready, setProfile }}>{children}</Ctx.Provider>
}
