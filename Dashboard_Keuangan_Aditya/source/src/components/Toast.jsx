import { createContext, useCallback, useContext, useRef, useState } from 'react'
import Icon from './Icon'

const Ctx = createContext(() => {})
export const useToast = () => useContext(Ctx)

// Notifikasi singkat: jenis 'sukses' | 'galat' | 'info'
export function ToastProvider({ children }) {
  const [daftar, setDaftar] = useState([])
  const idRef = useRef(0)

  const tutup = useCallback((id) => setDaftar((d) => d.filter((t) => t.id !== id)), [])
  const toast = useCallback((teks, jenis = 'sukses', detail) => {
    const id = ++idRef.current
    setDaftar((d) => [...d.slice(-2), { id, teks, jenis, detail }])
    setTimeout(() => tutup(id), jenis === 'galat' ? 6000 : 3800)
  }, [tutup])

  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts" role="region" aria-label="Notifikasi" aria-live="polite">
        {daftar.map((t) => (
          <div key={t.id} className={`toast ${t.jenis}`} role={t.jenis === 'galat' ? 'alert' : 'status'}>
            <span className="toast-ico"><Icon nama={t.jenis === 'sukses' ? 'cek' : t.jenis === 'galat' ? 'waspada' : 'info'} ukuran={16} /></span>
            <div className="toast-isi"><b>{t.teks}</b>{t.detail && <span>{t.detail}</span>}</div>
            <button type="button" className="btn-icon" onClick={() => tutup(t.id)} aria-label="Tutup notifikasi"><Icon nama="tutup" ukuran={14} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
