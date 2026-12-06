import { useState } from 'react'
import Icon from './Icon'
import { Segmen } from './Ui'

const Logo = () => (
  <span className="merek-logo" aria-hidden="true">
    <svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 24V8m0 9 8-9m-8 9 8 7" /></svg>
  </span>
)

export function Splash({ teks = 'Memuat...' }) {
  return (
    <div className="splash" role="status">
      <Logo />
      <span>{teks}</span>
    </div>
  )
}

export function SetupSupabase() {
  return (
    <div className="auth-wrap">
      <div className="auth-form">
        <h1>Supabase belum dihubungkan</h1>
        <p className="auth-sub">Fitur akun butuh dua nilai dari project Supabase-mu. Ikuti SETUP_LOGIN.md, lalu isi:</p>
        <pre className="kode">VITE_SUPABASE_URL=...{'\n'}VITE_SUPABASE_ANON_KEY=...</pre>
        <p className="bantu">Lokal: simpan di file <b>.env</b> di folder <b>source</b>, lalu jalankan ulang <b>npm run dev</b>. Di Vercel: Settings, Environment Variables, lalu Redeploy.</p>
      </div>
    </div>
  )
}

export default function Auth({ masuk, daftar }) {
  const [mode, setMode] = useState('masuk')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [lihat, setLihat] = useState(false)
  const [galat, setGalat] = useState('')
  const [info, setInfo] = useState('')
  const [proses, setProses] = useState(false)

  const ganti = (m) => { setMode(m); setGalat(''); setInfo('') }

  const kirim = async (e) => {
    e.preventDefault()
    setGalat(''); setInfo('')
    if (mode === 'daftar' && !nama.trim()) return setGalat('Isi namamu dulu.')
    if (!email.trim()) return setGalat('Isi email dulu.')
    if (sandi.length < 6) return setGalat('Kata sandi minimal 6 karakter.')
    setProses(true)
    try {
      if (mode === 'masuk') {
        await masuk(email.trim(), sandi)
      } else {
        const { perluKonfirmasi } = await daftar(nama.trim(), email.trim(), sandi)
        if (perluKonfirmasi) {
          setInfo('Akun dibuat. Kami mengirim tautan konfirmasi ke emailmu. Klik tautan itu, lalu masuk di sini.')
          setMode('masuk'); setSandi('')
        }
      }
    } catch (err) {
      setGalat(err.message)
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="auth">
      <aside className="auth-sisi">
        <div className="merek" style={{ padding: 0 }}>
          <Logo />
          <div><b>Keuangan Aditya</b><small>Catatan keuangan pribadi</small></div>
        </div>
        <div className="auth-pesan">
          <h2>Catatan keuanganmu, rapi di satu tempat.</h2>
          <ul>
            <li><Icon nama="excel" ukuran={18} /><span>Import file Excel catatanmu, atau tambah transaksi langsung.</span></li>
            <li><Icon nama="prediksi" ukuran={18} /><span>Lihat perkiraan pengeluaran dan saldo akhir bulan.</span></li>
            <li><Icon nama="tabungan" ukuran={18} /><span>Pantau target tabungan dan pilih langkah berhemat.</span></li>
          </ul>
        </div>
        <p className="auth-kredit">Dibuat oleh Aditya Nurrohmat · NIM 241011701296</p>
      </aside>

      <main className="auth-wrap">
        <form className="auth-form" onSubmit={kirim} noValidate>
          <div className="auth-merek-kecil"><Logo /><b>Keuangan Aditya</b></div>
          <h1>{mode === 'masuk' ? 'Masuk ke akunmu' : 'Buat akun baru'}</h1>
          <p className="auth-sub">
            {mode === 'masuk'
              ? 'Data keuangan yang tampil adalah milik akun yang masuk.'
              : 'Setiap akun punya data sendiri. Tidak ada yang bisa melihat datamu.'}
          </p>

          <Segmen label="Pilih masuk atau daftar" nilai={mode} onChange={ganti} opsi={[['masuk', 'Masuk'], ['daftar', 'Daftar']]} />

          {mode === 'daftar' && (
            <label className="field">
              <span>Nama</span>
              <input className="input" type="text" autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama panggilanmu" />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
          </label>
          <label className="field">
            <span>Kata sandi</span>
            <div className="input-sandi">
              <input
                className="input"
                type={lihat ? 'text' : 'password'}
                autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                placeholder={mode === 'daftar' ? 'Minimal 6 karakter' : 'Kata sandimu'}
              />
              <button type="button" className="btn-icon" onClick={() => setLihat((v) => !v)} aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                <Icon nama={lihat ? 'mataTutup' : 'mata'} ukuran={17} />
              </button>
            </div>
          </label>

          {galat && <p className="pesan galat" role="alert"><Icon nama="waspada" ukuran={16} /><span>{galat}</span></p>}
          {info && <p className="pesan sukses" role="status"><Icon nama="cek" ukuran={16} /><span>{info}</span></p>}

          <button type="submit" className="btn primer auth-kirim" disabled={proses}>
            {proses ? 'Memproses...' : mode === 'masuk' ? 'Masuk' : 'Buat akun'}
          </button>

          <p className="bantu auth-alih">
            {mode === 'masuk' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
            <button type="button" className="tautan" onClick={() => ganti(mode === 'masuk' ? 'daftar' : 'masuk')}>
              {mode === 'masuk' ? 'Daftar di sini' : 'Masuk di sini'}
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}
