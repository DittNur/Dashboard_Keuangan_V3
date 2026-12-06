import { useState } from 'react'
import { rp } from '../lib/format'
import Icon from './Icon'
import Modal from './Modal'
import { useToast } from './Toast'

const KATEGORI_KELUAR = ['Jajan/Makanan', 'Transport', 'Kebutuhan', 'Lainnya']
const KATEGORI_MASUK = ['Uang Harian', 'Penjualan Game', 'Tabungan', 'Lainnya']
const AKUN_LIST = ['Cash', 'Blu BCA']

export default function TambahTransaksiModal({ terbuka, onTutup, onTambah, defaultTanggal }) {
  const toast = useToast()
  const hariIni = new Date().toISOString().slice(0, 10)
  const [tgl, setTgl] = useState(defaultTanggal || hariIni)
  const [tipe, setTipe] = useState('Keluar')
  const [kat, setKat] = useState('Jajan/Makanan')
  const [akun, setAkun] = useState('Cash')
  const [ket, setKet] = useState('')
  const [nominal, setNominal] = useState('')
  const [galat, setGalat] = useState('')

  if (!terbuka) return null

  const gantiTipe = (tipeBaru) => {
    setTipe(tipeBaru)
    setKat(tipeBaru === 'Masuk' ? 'Uang Harian' : 'Jajan/Makanan')
    setGalat('')
  }

  const submitForm = (e, tutupSetelah = true) => {
    e.preventDefault()
    const nilai = Number(String(nominal).replace(/[^0-9]/g, ''))
    if (!tgl) { setGalat('Tanggal wajib diisi.'); return }
    if (!nilai || nilai <= 0) { setGalat('Isi nominal lebih dari Rp0.'); return }
    if (!ket.trim()) { setGalat('Isi keterangan transaksi, misalnya “Pembelian makanan”.'); return }

    onTambah({ tgl, tipe, kat, akun, ket: ket.trim(), nominal: nilai })
    toast('Transaksi disimpan', 'sukses', `${ket.trim()} · ${tipe === 'Masuk' ? '+' : '-'}${rp(nilai)}`)

    setGalat('')
    setKet('')
    setNominal('')
    if (tutupSetelah) onTutup()
  }

  const daftarKategori = tipe === 'Masuk' ? KATEGORI_MASUK : KATEGORI_KELUAR

  return (
    <Modal
      judul="Tambah transaksi"
      sub="Catat langsung tanpa Excel. Grafik, prediksi, dan keputusan ikut diperbarui."
      onTutup={onTutup}
      footer={
        <>
          <button type="button" className="btn" onClick={(e) => submitForm(e, false)}>Simpan dan tambah lagi</button>
          <button type="submit" form="form-transaksi" className="btn primer">Simpan transaksi</button>
        </>
      }
    >
      <form id="form-transaksi" onSubmit={(e) => submitForm(e, true)} style={{ display: 'grid', gap: 14 }} noValidate>
        <div className="tipe-pilih" role="group" aria-label="Jenis transaksi">
          <button type="button" className="tipe keluar" aria-pressed={tipe === 'Keluar'} onClick={() => gantiTipe('Keluar')}>
            <Icon nama="keluar" ukuran={16} /> Pengeluaran
          </button>
          <button type="button" className="tipe masuk" aria-pressed={tipe === 'Masuk'} onClick={() => gantiTipe('Masuk')}>
            <Icon nama="masuk" ukuran={16} /> Pemasukan
          </button>
        </div>

        <label className="field">
          <span>Nominal</span>
          <div className="input-rp">
            <b>Rp</b>
            <input className={`input ${galat.includes('nominal') ? 'galat' : ''}`} type="number" inputMode="numeric" min="100" step="100" placeholder="25000" value={nominal} onChange={(e) => setNominal(e.target.value)} />
          </div>
        </label>

        <label className="field">
          <span>Keterangan</span>
          <input
            className={`input ${galat.includes('Keterangan') ? 'galat' : ''}`}
            type="text"
            placeholder={tipe === 'Keluar' ? 'Pembelian makanan, bensin, kuota' : 'Uang harian, penjualan item game'}
            value={ket}
            onChange={(e) => setKet(e.target.value)}
          />
        </label>

        <div className="dua">
          <label className="field">
            <span>Kategori</span>
            <select className="input" value={kat} onChange={(e) => setKat(e.target.value)}>
              {daftarKategori.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Akun</span>
            <select className="input" value={akun} onChange={(e) => setAkun(e.target.value)}>
              {AKUN_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Tanggal</span>
          <input className="input" type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} />
        </label>

        {kat === 'Tabungan' && (
          <p className="pesan info"><Icon nama="info" ukuran={16} /><span>Transaksi kategori Tabungan dihitung sebagai setoran dan menambah progres target tabungan.</span></p>
        )}
        {galat && <p className="pesan galat" role="alert"><Icon nama="waspada" ukuran={16} /><span>{galat}</span></p>}
      </form>
    </Modal>
  )
}
