import { useRef, useState } from 'react'
import { exportKeExcel, parseFileKeuangan } from '../lib/useKeuanganData'
import { rp, sum, tgl } from '../lib/format'
import { Lencana, Segmen } from './Ui'
import Icon from './Icon'
import Modal from './Modal'
import { useToast } from './Toast'

export default function ImportModal({ terbuka, onTutup, dataset, onSimpan, onReset, namaPengguna }) {
  const toast = useToast()
  const inputRef = useRef(null)
  const [mode, setMode] = useState('replace') // 'replace' | 'append'
  const [pratinjau, setPratinjau] = useState(null)
  const [galat, setGalat] = useState('')
  const [sedangBaca, setSedangBaca] = useState(false)
  const [tarik, setTarik] = useState(false)
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false)

  if (!terbuka) return null

  const tanganiFile = async (file) => {
    if (!file) return
    setGalat('')
    setSedangBaca(true)
    try {
      const hasil = await parseFileKeuangan(file)
      setPratinjau(hasil)
    } catch (err) {
      setPratinjau(null)
      const pesan = err?.message || 'Gagal membaca file. Pastikan formatnya Excel, CSV, atau JSON yang sesuai.'
      setGalat(pesan)
      toast('File tidak bisa dibaca', 'galat', pesan)
    } finally {
      setSedangBaca(false)
    }
  }

  const konfirmasiImport = () => {
    if (!pratinjau) return
    onSimpan(pratinjau, mode)
    toast('Data diimpor', 'sukses', `${pratinjau.tx.length} transaksi dari ${pratinjau.sumber}`)
    setPratinjau(null)
    setGalat('')
    onTutup()
  }

  const unduh = () => {
    try { const namaFile = exportKeExcel(dataset, namaPengguna); toast('Excel diunduh', 'sukses', namaFile) }
    catch { toast('Gagal mengunduh Excel', 'galat', 'Coba lagi atau muat ulang halaman.') }
  }

  const totalMasukBaru = pratinjau ? sum(pratinjau.tx.map((t) => t.masuk)) : 0
  const totalKeluarBaru = pratinjau ? sum(pratinjau.tx.map((t) => t.keluar)) : 0
  const totalTabBaru = pratinjau ? sum(pratinjau.tab.filter((t) => t.jenis === 'Setoran').map((t) => t.jumlah)) : 0

  return (
    <Modal
      judul="Import dan export data"
      sub="Unggah file Excel, CSV, atau JSON untuk memperbarui semua angka dan grafik."
      onTutup={onTutup}
      lebar={580}
      footer={pratinjau ? (
        <>
          <button type="button" className="btn" onClick={() => setPratinjau(null)}>Batal</button>
          <button type="button" className="btn primer" onClick={konfirmasiImport}>Impor data</button>
        </>
      ) : (
        <button type="button" className="btn" onClick={onTutup}>Tutup</button>
      )}
    >
      <div className="sumber">
        <div>
          <small>Data di akunmu</small>
          <b>{dataset.sumber}</b>
          <small>{dataset.tx.length} transaksi · {dataset.tab.filter((t) => t.jenis === 'Setoran').length} setoran tabungan</small>
        </div>
        <div>
          <button type="button" className="btn kecil" onClick={unduh} disabled={dataset.tx.length === 0}><Icon nama="unduh" ukuran={15} />Unduh Excel</button>
          {dataset.tx.length > 0 && (
            <button
              type="button"
              className="btn kecil bahaya"
              onClick={() => {
                if (!konfirmasiHapus) { setKonfirmasiHapus(true); return }
                onReset(); setPratinjau(null); setKonfirmasiHapus(false)
                toast('Data akunmu dikosongkan')
              }}
              onBlur={() => setKonfirmasiHapus(false)}
            >
              <Icon nama="sampah" ukuran={15} />{konfirmasiHapus ? 'Klik lagi untuk menghapus semua' : 'Kosongkan data'}
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        <span className="bantu" style={{ fontWeight: 600 }}>Cara memakai file</span>
        <Segmen label="Mode import" nilai={mode} onChange={setMode} opsi={[['replace', 'Ganti semua data'], ['append', 'Gabungkan dengan data yang ada']]} />
      </div>

      <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv,.json" hidden onChange={(e) => { tanganiFile(e.target.files?.[0]); e.target.value = '' }} />
      <button
        type="button"
        className={`dropzone ${tarik ? 'tarik' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setTarik(true) }}
        onDragLeave={() => setTarik(false)}
        onDrop={(e) => { e.preventDefault(); setTarik(false); tanganiFile(e.dataTransfer.files?.[0]) }}
        onClick={() => inputRef.current?.click()}
      >
        <Icon nama="unggah" ukuran={22} />
        <b>{sedangBaca ? 'Membaca file...' : 'Pilih file atau tarik ke sini'}</b>
        <small>Kolom yang dibaca: Tanggal, Kategori, Tipe Transaksi (Masuk/Keluar), Metode Bayar, Keterangan, Nominal, Catatan. File Excel, CSV, atau JSON lama juga bisa.</small>
      </button>

      {galat && <p className="pesan galat" role="alert"><Icon nama="waspada" ukuran={16} /><span>{galat}</span></p>}

      {pratinjau && (
        <div className="pratinjau">
          <div className="pratinjau-kepala">
            <b>{pratinjau.sumber}</b>
            <Lencana jenis="hijau">{pratinjau.tx.length} transaksi siap</Lencana>
          </div>
          <dl className="kv">
            <div><dt>Rentang tanggal</dt><dd>{tgl(pratinjau.tx[0].tgl)} – {tgl(pratinjau.tx[pratinjau.tx.length - 1].tgl)}</dd></div>
            <div><dt>Total pemasukan</dt><dd className="pos">+{rp(totalMasukBaru)}</dd></div>
            <div><dt>Total pengeluaran</dt><dd className="neg">-{rp(totalKeluarBaru)}</dd></div>
            <div><dt>Total tabungan</dt><dd className="ungu">{rp(totalTabBaru)}</dd></div>
          </dl>
        </div>
      )}
    </Modal>
  )
}
