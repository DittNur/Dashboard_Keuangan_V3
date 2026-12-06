import { useEffect, useId, useRef, useState } from 'react'
import { rp, rpRingkas, tglPendek, tgl } from '../lib/format'

// Warna mengikuti tema (didefinisikan di CSS).
export const WARNA = {
  hijau: 'var(--c-masuk)',
  oranye: 'var(--c-keluar)',
  biru: 'var(--c-teal)',
  ungu: 'var(--c-emas)',
  navy: 'var(--c-navy)',
  abu: 'var(--c-abu)',
  merah: 'var(--c-keluar)',
}

function useLebar(awal = 640) {
  const ref = useRef(null)
  const [w, setW] = useState(awal)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

function skalaBagus(min, max, n = 4) {
  if (max <= min) max = min + 1
  const kasar = (max - min) / n
  const pangkat = 10 ** Math.floor(Math.log10(kasar))
  const f = kasar / pangkat
  const langkah = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pangkat
  const lo = Math.floor(min / langkah) * langkah
  const hi = Math.ceil(max / langkah) * langkah
  const ticks = []
  for (let v = lo; v <= hi + langkah / 2; v += langkah) ticks.push(v)
  return { lo, hi, ticks }
}

const Legenda = ({ seri }) => (
  <ul className="legenda">
    {seri.map((s) => (
      <li key={s.nama}>
        <i style={{ background: s.putus ? 'transparent' : s.warna, borderTop: s.putus ? `2px dashed ${s.warna}` : undefined }} />
        {s.nama}
      </li>
    ))}
  </ul>
)

export function LineChart({ x, seri, area = false, tinggi = 260, garisVertikal, label }) {
  const [ref, W] = useLebar()
  const uid = useId().replace(/:/g, '')
  const [aktif, setAktif] = useState(null)
  const ml = 48, mr = 12, mt = 12, mb = 26
  const iw = W - ml - mr, ih = tinggi - mt - mb
  const n = x.length
  const semua = seri.flatMap((s) => s.nilai).filter((v) => v != null && Number.isFinite(v))
  const { lo, hi, ticks } = skalaBagus(Math.min(0, ...semua, 0), Math.max(...semua, 1))
  const px = (i) => ml + (n > 1 ? (i * iw) / (n - 1) : iw / 2)
  const py = (v) => mt + ih - ((v - lo) / (hi - lo)) * ih

  const segmen = (nilai) => {
    const out = []
    let cur = []
    nilai.forEach((v, i) => {
      if (v == null) { if (cur.length) out.push(cur); cur = [] } else cur.push([px(i), py(v)])
    })
    if (cur.length) out.push(cur)
    return out
  }
  const d = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')

  const jumlahLabel = Math.max(2, Math.min(7, Math.floor(iw / 90)))
  const idxLabel = [...new Set(Array.from({ length: jumlahLabel }, (_, k) => Math.round((k * (n - 1)) / (jumlahLabel - 1))))]

  const gerak = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const rel = ((e.clientX - r.left) / r.width) * W
    setAktif(Math.max(0, Math.min(n - 1, Math.round(((rel - ml) / iw) * (n - 1)))))
  }
  const tipKiri = aktif != null && px(aktif) > W * 0.6

  return (
    <div className="grafik" ref={ref}>
      <Legenda seri={seri} />
      <div className="grafik-area" style={{ height: tinggi }}>
        <svg width={W} height={tinggi} role="img" aria-label={label} onPointerMove={gerak} onPointerLeave={() => setAktif(null)}>
          <defs>
            {seri.map((s, i) => (
              <linearGradient id={`${uid}a${i}`} key={i} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={s.warna} stopOpacity=".16" />
                <stop offset="1" stopColor={s.warna} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={ml} x2={W - mr} y1={py(t)} y2={py(t)} className={t === 0 ? 'sumbu nol' : 'sumbu'} />
              <text x={ml - 8} y={py(t) + 4} textAnchor="end" className="teks-sumbu">{rpRingkas(t)}</text>
            </g>
          ))}
          {idxLabel.map((i) => (
            <text key={i} x={px(i)} y={tinggi - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="teks-sumbu">{tglPendek(x[i])}</text>
          ))}
          {garisVertikal != null && garisVertikal >= 0 && garisVertikal < n - 1 && (
            <g>
              <line x1={px(garisVertikal)} x2={px(garisVertikal)} y1={mt} y2={mt + ih} className="garis-batas" />
              <text x={px(garisVertikal) + 6} y={mt + 10} className="teks-sumbu">perkiraan</text>
            </g>
          )}
          {area && seri.map((s, i) => segmen(s.nilai).map((pts, k) => (
            <path key={`${i}-${k}`} d={`${d(pts)}L${pts[pts.length - 1][0]} ${py(Math.max(0, lo))}L${pts[0][0]} ${py(Math.max(0, lo))}Z`} fill={`url(#${uid}a${i})`} />
          )))}
          {seri.map((s, i) => segmen(s.nilai).map((pts, k) => (
            <path key={`l${i}-${k}`} d={d(pts)} fill="none" stroke={s.warna} strokeWidth={s.tebal || 2} strokeDasharray={s.putus ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
          )))}
          {aktif != null && (
            <g>
              <line x1={px(aktif)} x2={px(aktif)} y1={mt} y2={mt + ih} className="garis-hover" />
              {seri.map((s, i) => s.nilai[aktif] != null && (
                <circle key={i} cx={px(aktif)} cy={py(s.nilai[aktif])} r="4" fill="var(--panel)" stroke={s.warna} strokeWidth="2" />
              ))}
            </g>
          )}
        </svg>
        {aktif != null && (
          <div className="tip" style={{ left: tipKiri ? undefined : px(aktif) + 12, right: tipKiri ? W - px(aktif) + 12 : undefined, top: 8 }}>
            <b>{tgl(x[aktif])}</b>
            {seri.map((s) => s.nilai[aktif] != null && (
              <div key={s.nama}><i style={{ background: s.warna }} /><span>{s.nama}</span><em>{rp(s.nilai[aktif])}</em></div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function BarChart({ kategori, seri, tinggi = 250 }) {
  const [ref, W] = useLebar()
  const [aktif, setAktif] = useState(null)
  const ml = 46, mr = 8, mt = 14, mb = 40
  const iw = W - ml - mr, ih = tinggi - mt - mb
  const semua = seri.flatMap((s) => s.nilai)
  const { lo, hi, ticks } = skalaBagus(Math.min(0, ...semua), Math.max(...semua, 1))
  const py = (v) => mt + ih - ((v - lo) / (hi - lo)) * ih
  const gw = iw / kategori.length
  const bw = Math.min(34, (gw * 0.7) / seri.length)
  const potong = (t) => {
    const kata = String(t).split(' ')
    const maks = Math.max(7, Math.floor(gw / 6.5))
    const baris = ['']
    kata.forEach((k) => { const b = baris[baris.length - 1]; if ((b + ' ' + k).trim().length <= maks) baris[baris.length - 1] = (b + ' ' + k).trim(); else baris.push(k) })
    return baris.slice(0, 2)
  }
  return (
    <div className="grafik" ref={ref}>
      <Legenda seri={seri} />
      <div className="grafik-area" style={{ height: tinggi }}>
        <svg width={W} height={tinggi} role="img" aria-label={`Diagram batang: ${kategori.join(', ')}`} onPointerLeave={() => setAktif(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={ml} x2={W - mr} y1={py(t)} y2={py(t)} className={t === 0 ? 'sumbu nol' : 'sumbu'} />
              <text x={ml - 8} y={py(t) + 4} textAnchor="end" className="teks-sumbu">{rpRingkas(t)}</text>
            </g>
          ))}
          {kategori.map((k, gi) => {
            const x0 = ml + gi * gw + (gw - bw * seri.length - 3 * (seri.length - 1)) / 2
            return (
              <g key={k} onPointerEnter={() => setAktif(gi)}>
                <rect x={ml + gi * gw} y={mt} width={gw} height={ih} fill="transparent" />
                {aktif === gi && <rect x={ml + gi * gw + 2} y={mt} width={gw - 4} height={ih} className="sorot" />}
                {seri.map((s, si) => {
                  const v = s.nilai[gi]
                  const y = Math.min(py(v), py(0))
                  return <rect key={s.nama} x={x0 + si * (bw + 3)} y={y} width={bw} height={Math.max(1, Math.abs(py(v) - py(0)))} rx="3" fill={s.warna} />
                })}
                <text x={ml + gi * gw + gw / 2} y={tinggi - mb + 16} textAnchor="middle" className="teks-sumbu">
                  {potong(k).map((b, i) => <tspan key={i} x={ml + gi * gw + gw / 2} dy={i ? 12 : 0}>{b}</tspan>)}
                </text>
              </g>
            )
          })}
        </svg>
        {aktif != null && (
          <div className="tip" style={{ left: Math.min(W - 200, Math.max(4, ml + aktif * gw + gw / 2 - 90)), top: 4 }}>
            <b>{kategori[aktif]}</b>
            {seri.map((s) => <div key={s.nama}><i style={{ background: s.warna }} /><span>{s.nama}</span><em>{rp(s.nilai[aktif])}</em></div>)}
          </div>
        )}
      </div>
    </div>
  )
}

export function Cincin({ persen, warna = WARNA.hijau, ukuran = 132, sub }) {
  const tebal = 10
  const r = (ukuran - tebal) / 2
  const k = 2 * Math.PI * r
  const p = Math.max(0, Math.min(100, persen || 0))
  return (
    <div className="cincin" style={{ width: ukuran, height: ukuran }} role="img" aria-label={`${Math.round(p)} persen ${sub || ''}`}>
      <svg width={ukuran} height={ukuran} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" className="cincin-jalur" strokeWidth={tebal} />
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke={warna} strokeWidth={tebal} strokeLinecap="round" strokeDasharray={`${(p / 100) * k} ${k}`} className="cincin-isi" />
      </svg>
      <div className="cincin-teks"><b>{Math.round(p)}%</b>{sub && <span>{sub}</span>}</div>
    </div>
  )
}

export function Donat({ item, formatNilai = (i) => rp(i.nilai), ukuran = 150, pusat }) {
  const total = item.reduce((s, i) => s + Math.max(0, i.nilai), 0)
  const tebal = 18
  const r = (ukuran - tebal) / 2
  const k = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="donat">
      <div className="donat-gbr" style={{ width: ukuran, height: ukuran }}>
        <svg width={ukuran} height={ukuran} style={{ transform: 'rotate(-90deg)' }} role="img" aria-label={item.map((i) => `${i.nama} ${formatNilai(i)}`).join(', ')}>
          <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" className="cincin-jalur" strokeWidth={tebal} />
          {total > 0 && item.map((i) => {
            const len = (Math.max(0, i.nilai) / total) * k
            const el = <circle key={i.nama} cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke={i.warna} strokeWidth={tebal} strokeDasharray={`${Math.max(0, len - 2)} ${k}`} strokeDashoffset={-offset} />
            offset += len
            return el
          })}
        </svg>
        {pusat && <div className="cincin-teks">{pusat}</div>}
      </div>
      <ul className="donat-ket">
        {item.map((i) => (
          <li key={i.nama}>
            <i style={{ background: i.warna }} />
            <span>{i.nama}</span>
            <b>{formatNilai(i)}</b>
            <em>{total ? Math.round((Math.max(0, i.nilai) / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  )
}
export const Pie = Donat

export function Spark({ data, warna = WARNA.hijau, tinggi = 34 }) {
  const uid = useId().replace(/:/g, '')
  const w = 120
  const mn = Math.min(...data), mx = Math.max(...data)
  const rg = mx - mn || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, 3 + (tinggi - 6) * (1 - (v - mn) / rg)])
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${tinggi}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={warna} stopOpacity=".18" /><stop offset="1" stopColor={warna} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d}L${w} ${tinggi}L0 ${tinggi}Z`} fill={`url(#${uid})`} />
      <path d={d} fill="none" stroke={warna} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}
