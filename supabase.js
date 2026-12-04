import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null
export const money = n => 'NPR ' + Number(n || 0).toLocaleString('en-IN')
export const STATUSES = ['Pending', 'Accepted', 'Rejected', 'In Progress', 'Completed', 'Cancelled']
export const q = async p => { const { data, error } = await p; if (error) console.error(error); return data ?? [] }
