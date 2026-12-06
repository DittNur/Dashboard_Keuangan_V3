import { useMemo, useState } from 'react'
import { buatHarian } from '../lib/models'
import { rp, tgl, sum } from '../lib/format'
import { Kartu, KepalaHalaman, PilihBulan, Lencana, Segmen, Kosong } from '../components/Ui'
import { LineChart, Donat, Cincin, Spark, WARNA } from '../components/Charts'
import Icon from '../components/Icon'

const kumulatif = (a) => { let s = 0; return a.map((v) => (s += v)) }

function Rincian({ baris, total, warna }) {
  if (!baris.length) return <Kosong ikon="kosong" judul="Belum ada data" teks="Kategori muncul setelah ada transaksi pada periode ini." />
  return baris.map(([k, v]) => (
    <div className="rincian" key={k}>
      <div><span>{k}</span><span><b>{rp(v)}</b><em>{Math.round((v / total) * 100)}%</em></span></div>
      <div className="batang"><div style={{ width: `${(v / total) * 100}%`, background: warna }} /></div>
    </div>
  ))
}

export default function Dashboard({ dataset, bukaImport, bukaTambah, onHapusManual, cari: cariProp, setCari: setCariProp }) {
  const [bulan, setBulan] = useState('all')
  const [cariLokal, setCariLokal] = useState('')
  const [jenis, setJenis] = useState('semua')
  const cari = cariProp ?? cariLokal
  const setCari = setCariProp ?? setCariLokal

  const harian = useMemo(() => buatHarian(dataset.tx), [dataset.tx])
  const tx = useMemo(() => dataset.tx.filter((t) => bulan === 'all' || t.tgl.startsWith(bulan)), [dataset.tx, bulan])
  const masuk = sum(tx.map((t) => t.masuk)), keluar = sum(tx.map((t) => t.keluar))
  const akun = (a) => sum(tx.filter((t) => t.akun === a).map((t) => t.masuk - t.keluar))

  const baris = harian.rows.filter((r) => bulan === 'all' || r.tgl.startsWith(bulan))
  const kategori = (f) => {
    const o = {}
    tx.forEach((t) => { const v = f(t); if (v > 0) o[t.kat] = (o[t.kat] || 0) + v })
    return Object.entries(o).sort((a, b) => b[1] - a[1])
  }
  const setor = dataset.tab.filter((t) => t.jenis === 'Setoran')
  const target = dataset.tab.find((t) => t.jenis === 'Target') || { jumlah: 1000000 }
  const tabungan = sum(setor.map((t) => t.jumlah))
  const persen = Math.min(100, (tabungan / Math.max(1, target.jumlah)) * 100)
  const q = cari.toLowerCase()
  const daftar = tx
    .filter((t) => (jenis === 'semua' ? true : jenis === 'masuk' ? t.masuk > 0 : t.keluar > 0))
    .filter((t) => !q || (t.ket + t.kat + t.akun).toLowerCase().includes(q))
    .slice().reverse()

  const rentangTeks = dataset.tx.length > 0
    ? `${tgl(dataset.tx[0].tgl)} – ${tgl(dataset.tx[dataset.tx.length - 1].tgl)}`
    : 'Belum ada transaksi'
  const sisa = masuk - keluar
  const terpakai = masuk > 0 ? Math.min(100, (keluar / masuk) * 100) : keluar > 0 ? 100 : 0

  return (
    <>
      <KepalaHalaman
        judul="Ringkasan keuangan"
        sub={<>{rentangTeks} · Sumber: <b>{dataset.sumber}</b></>}
        aksi={<PilihBulan value={bulan} onChange={setBulan} termasukDesember />}
      />

      <section className="hero" aria-label="Ringkasan saldo">
        <div className="hero-saldo">
          <div className="hero-label"><Icon nama="saldo" ukuran={16} />Sisa saldo</div>
          <div className={`hero-angka ${sisa < 0 ? 'minus' : ''}`}>{rp(sisa)}</div>
          <div className="hero-sub">Pemasukan dikurangi pengeluaran, {bulan === 'all' ? 'seluruh periode' : 'bulan terpilih'}</div>
          <div className="hero-spark"><Spark data={kumulatif(baris.map((r) => r.masuk - r.keluar))} warna={sisa < 0 ? WARNA.oranye : WARNA.biru} tinggi={64} /></div>
        </div>
        <div className="hero-sisi">
          <div className="hero-baris masuk">
            <div className="stat-label"><span className="stat-ico"><Icon nama="masuk" ukuran={15} /></span>Total pemasukan</div>
            <div className="stat-nilai">{rp(masuk)}</div>
            <Spark data={kumulatif(baris.map((r) => r.masuk))} warna={WARNA.hijau} />
          </div>
          <div className="hero-baris keluar">
            <div className="stat-label"><span className="stat-ico"><Icon nama="keluar" ukuran={15} /></span>Total pengeluaran</div>
            <div className="stat-nilai">{rp(keluar)}</div>
            <Spark data={kumulatif(baris.map((r) => r.keluar))} warna={WARNA.oranye} />
          </div>
        </div>
        <div className="alur">
          <div className="alur-atas">
            <span><b>{Math.round(terpakai)}%</b> pemasukan sudah terpakai</span>
            <span>{rp(Math.max(0, sisa))} masih tersisa</span>
          </div>
          <div className="alur-bar" role="img" aria-label={`${Math.round(terpakai)} persen pemasukan terpakai`}>
            <i style={{ width: `${terpakai}%`, background: WARNA.oranye }} />
            <i style={{ width: `${100 - terpakai}%`, background: WARNA.hijau }} />
          </div>
        </div>
      </section>

      <div className="grid g-7-5">
        <Kartu judul="Pemasukan dan pengeluaran harian" sub="Arahkan kursor ke grafik untuk melihat angka tiap hari">
          {baris.length > 1
            ? <LineChart area tinggi={330} x={baris.map((r) => r.tgl)} label="Pemasukan dan pengeluaran harian" seri={[
                { nama: 'Pemasukan', warna: WARNA.hijau, nilai: baris.map((r) => r.masuk) },
                { nama: 'Pengeluaran', warna: WARNA.oranye, nilai: baris.map((r) => r.keluar) },
              ]} />
            : <Kosong ikon="prediksi" judul="Belum ada data grafik" teks="Tambahkan beberapa transaksi agar tren harian muncul." />}
        </Kartu>

        <div className="tumpuk">
          <Kartu judul="Komposisi saldo per akun">
            <Donat
              ukuran={132}
              item={[
                { nama: 'Blu BCA', nilai: akun('Blu BCA'), warna: WARNA.biru },
                { nama: 'Cash', nilai: akun('Cash'), warna: WARNA.ungu },
              ]}
            />
          </Kartu>
          <Kartu judul="Target tabungan akhir tahun">
            <div className="target">
              <Cincin persen={persen} warna={WARNA.ungu} sub="tercapai" ukuran={118} />
              <dl className="kv">
                <div><dt>Terkumpul</dt><dd>{rp(tabungan)}</dd></div>
                <div><dt>Target 31 Des 2026</dt><dd>{rp(target.jumlah)}</dd></div>
                <div><dt>Kurang</dt><dd className="ungu">{rp(Math.max(0, target.jumlah - tabungan))}</dd></div>
              </dl>
            </div>
          </Kartu>
        </div>
      </div>

      <Kartu polos>
        <div className="dua-kolom">
          <div>
            <h3>Kategori pengeluaran <span className="neg">{rp(keluar)}</span></h3>
            <Rincian baris={kategori((t) => t.keluar)} total={keluar || 1} warna={WARNA.oranye} />
          </div>
          <div>
            <h3>Kategori pemasukan <span className="pos">{rp(masuk)}</span></h3>
            <Rincian baris={kategori((t) => t.masuk)} total={masuk || 1} warna={WARNA.hijau} />
          </div>
        </div>
      </Kartu>

      <Kartu
        polos
        judul="Riwayat transaksi"
        sub={`${daftar.length} transaksi${q ? ` untuk “${cari}”` : ''}`}
        aksi={
          <>
            {cari && <button type="button" className="btn kecil" onClick={() => setCari('')}>Hapus pencarian</button>}
            <Segmen label="Jenis transaksi" nilai={jenis} onChange={setJenis} opsi={[['semua', 'Semua'], ['masuk', 'Masuk'], ['keluar', 'Keluar']]} />
          </>
        }
      >
        {daftar.length === 0 ? (
          dataset.tx.length === 0 ? (
            <Kosong
              judul="Belum ada transaksi"
              teks="Catat transaksi pertamamu atau impor file Excel yang sudah ada."
              aksi={<div className="kepala-aksi" style={{ justifyContent: 'center', marginTop: 10 }}>
                <button type="button" className="btn primer" onClick={bukaTambah}><Icon nama="plus" ukuran={16} />Tambah transaksi</button>
                <button type="button" className="btn" onClick={bukaImport}><Icon nama="unggah" ukuran={16} />Import Excel</button>
              </div>}
            />
          ) : (
            <Kosong ikon="cari" judul="Tidak ada transaksi yang cocok" teks="Coba kata kunci lain, ganti filter jenis, atau pilih bulan yang berbeda." />
          )
        ) : (
          <div className="gulir tinggi">
            <table className="tabel-tx">
              <thead><tr><th>Tanggal</th><th>Transaksi</th><th>Kategori</th><th>Akun</th><th className="n">Nominal</th></tr></thead>
              <tbody>
                {daftar.map((t, i) => (
                  <tr key={t.id || i}>
                    <td className="redup t-tgl">{tgl(t.tgl)}</td>
                    <td className="t-ket">
                      <span className="tx-ket">
                        {t.ket}
                        {t.manual && <Lencana jenis="biru">manual</Lencana>}
                        {t.simulasi && <Lencana jenis="abu">simulasi</Lencana>}
                      </span>
                    </td>
                    <td className="t-kat"><Lencana jenis={t.masuk > 0 ? 'hijau' : 'netral'}>{t.kat}</Lencana></td>
                    <td className="redup t-akun">{t.akun}</td>
                    <td className="n t-nom">
                      <span className={`nominal ${t.masuk > 0 ? 'masuk' : ''}`}>{t.masuk > 0 ? '+' : '-'}{rp(t.masuk > 0 ? t.masuk : t.keluar)}</span>
                      {t.manual && onHapusManual && (
                        <button type="button" className="btn-icon btn-hapus" onClick={() => onHapusManual(t.id)} title="Hapus transaksi ini" aria-label={`Hapus transaksi ${t.ket}`}>
                          <Icon nama="sampah" ukuran={15} />
                        </button>
                      )}
                    </td>
                    <td className="t-meta"><span>{tgl(t.tgl)}</span><span className="t-sep">·</span><span>{t.kat}</span><span className="t-sep">·</span><span>{t.akun}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Kartu>
    </>
  )
}
