import { useCallback, useEffect, useState } from 'react'
import { supabase, supabaseSiap } from './supabase'

export function pesanGalat(err) {
  const t = String(err?.message || err || '').toLowerCase()
  if (t.includes('invalid login credentials')) return 'Email atau kata sandi salah.'
  if (t.includes('email not confirmed')) return 'Email belum dikonfirmasi. Buka kotak masuk emailmu dan klik tautan konfirmasi.'
  if (t.includes('already registered') || t.includes('already been registered')) return 'Email ini sudah terdaftar. Silakan masuk.'
  if (t.includes('at least 6')) return 'Kata sandi minimal 6 karakter.'
  if (t.includes('valid email') || t.includes('invalid email')) return 'Format email belum benar.'
  if (t.includes('rate limit') || t.includes('too many')) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.'
  if (t.includes('failed to fetch') || t.includes('network')) return 'Tidak bisa terhubung ke server. Periksa koneksi internetmu.'
  return 'Terjadi kesalahan. Coba lagi sebentar.'
}

export function useAuth() {
  const [sesi, setSesi] = useState(null)
  const [memuat, setMemuat] = useState(supabaseSiap)

  useEffect(() => {
    if (!supabase) return undefined
    let aktif = true
    supabase.auth.getSession().then(({ data }) => {
      if (!aktif) return
      setSesi(data.session)
      setMemuat(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesi(s))
    return () => {
      aktif = false
      data.subscription.unsubscribe()
    }
  }, [])

  const masuk = useCallback(async (email, sandi) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: sandi })
    if (error) throw new Error(pesanGalat(error))
  }, [])

  // Hasil: { perluKonfirmasi } kalau Supabase meminta konfirmasi email dulu.
  const daftar = useCallback(async (nama, email, sandi) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password: sandi,
      options: { data: { nama } },
    })
    if (error) throw new Error(pesanGalat(error))
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('Email ini sudah terdaftar. Silakan masuk.')
    }
    return { perluKonfirmasi: !data.session }
  }, [])

  const keluar = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const user = sesi?.user ?? null
  const nama = user?.user_metadata?.nama || user?.email?.split('@')[0] || 'Pengguna'
  return { user, nama, memuat, masuk, daftar, keluar }
}
