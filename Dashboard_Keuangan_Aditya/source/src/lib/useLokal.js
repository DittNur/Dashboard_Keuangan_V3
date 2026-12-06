import { useEffect, useState } from 'react'

let prefiks = ''
// Pisahkan pengaturan lokal (slider, alpha, dll.) per akun di browser yang sama.
export const aturPenggunaLokal = (id) => { prefiks = id ? `${id}:` : '' }

// State yang otomatis tersimpan di localStorage (sama seperti useState).
export function useLokal(kunci, awal) {
  const k = `keuangan-aditya:${prefiks}${kunci}`
  const [nilai, setNilai] = useState(() => {
    try {
      const raw = localStorage.getItem(k)
      if (raw != null) return JSON.parse(raw)
    } catch { /* abaikan */ }
    return awal
  })
  useEffect(() => {
    try { localStorage.setItem(k, JSON.stringify(nilai)) } catch { /* abaikan */ }
  }, [k, nilai])
  return [nilai, setNilai]
}
