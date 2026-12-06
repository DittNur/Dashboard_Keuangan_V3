import { createClient } from '@supabase/supabase-js'

// Isi lewat file .env (lokal) atau Environment Variables di Vercel.
const url = import.meta.env.VITE_SUPABASE_URL
const kunciPublik = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseSiap = Boolean(url && kunciPublik)

export const supabase = supabaseSiap
  ? createClient(url, kunciPublik, { auth: { persistSession: true, autoRefreshToken: true } })
  : null
