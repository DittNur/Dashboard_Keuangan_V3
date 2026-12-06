import Icon from './Icon'
import { Spark } from './Charts'

export const Kartu = ({ judul, sub, aksi, children, className = '', polos = false }) => (
  <section className={`kartu ${polos ? 'polos' : ''} ${className}`}>
    {(judul || aksi) && (
      <header className="kartu-kepala">
        <div>
          {judul && <h3>{judul}</h3>}
          {sub && <p>{sub}</p>}
        </div>
        {aksi && <div className="kartu-aksi">{aksi}</div>}
      </header>
    )}
    {children}
  </section>
)

export const Lencana = ({ jenis = 'abu', children }) => <span className={`lencana ${jenis}`}>{children}</span>

export const Catatan = ({ children, jenis }) => <p className={`catatan ${jenis || ''}`}><Icon nama="info" ukuran={15} /><span>{children}</span></p>

// Deretan angka ringkas dalam satu panel (bukan kartu terpisah-pisah).
export const Strip = ({ children, kolom }) => (
  <div className="strip" style={kolom ? { '--kol': kolom } : undefined}>{children}</div>
)

export const Angka = ({ label, ikon, nilai, warna, catatan, spark, kecil }) => (
  <div className={`stat ${kecil ? 'kecil' : ''}`} style={warna ? { '--tone': warna } : undefined}>
    <div className="stat-label">
      {ikon && <span className="stat-ico"><Icon nama={ikon} ukuran={15} /></span>}
      <span>{label}</span>
    </div>
    <div className="stat-nilai">{nilai}</div>
    {catatan && <div className="stat-catatan">{catatan}</div>}
    {spark && spark.length > 1 && <Spark data={spark} warna={warna} />}
  </div>
)

export const KepalaHalaman = ({ judul, sub, aksi }) => (
  <div className="kepala">
    <div>
      <h1>{judul}</h1>
      {sub && <p>{sub}</p>}
    </div>
    {aksi && <div className="kepala-aksi">{aksi}</div>}
  </div>
)

const BULAN_PILIHAN = [
  ['all', 'Semua bulan'],
  ['2026-09', 'September 2026'],
  ['2026-10', 'Oktober 2026'],
  ['2026-11', 'November 2026'],
  ['2026-12', 'Desember 2026'],
]

export function PilihBulan({ value, onChange, termasukDesember }) {
  const opsi = termasukDesember ? BULAN_PILIHAN : BULAN_PILIHAN.filter(([v]) => v !== '2026-12')
  return (
    <label className="pilih">
      <Icon nama="kalender" ukuran={15} />
      <span className="sr">Filter bulan</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Filter bulan">
        {opsi.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  )
}

// Kontrol segmen (mis. Semua / Masuk / Keluar)
export const Segmen = ({ nilai, onChange, opsi, label }) => (
  <div className="segmen" role="group" aria-label={label}>
    {opsi.map(([v, t]) => (
      <button key={v} type="button" aria-pressed={nilai === v} className={nilai === v ? 'on' : ''} onClick={() => onChange(v)}>{t}</button>
    ))}
  </div>
)

// Slider simulasi dengan nilai dan keterangan
export function Slider({ judul, lencana, jenisLencana = 'abu', min, max, step, value, onChange, warna, kiri, kanan, aria }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="slider">
      <div className="slider-atas">
        <b>{judul}</b>
        <Lencana jenis={jenisLencana}>{lencana}</Lencana>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria || judul}
        style={{ '--pct': `${pct}%`, '--tone': warna }}
      />
      <div className="slider-bawah"><span>{kiri}</span><span>{kanan}</span></div>
    </div>
  )
}

export const Kosong = ({ ikon = 'kosong', judul, teks, aksi }) => (
  <div className="kosong">
    <span className="kosong-ico"><Icon nama={ikon} ukuran={22} /></span>
    <b>{judul}</b>
    {teks && <p>{teks}</p>}
    {aksi}
  </div>
)
