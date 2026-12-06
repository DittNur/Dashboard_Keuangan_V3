// Model hitung keuangan.
// CATATAN: file ini disusun ulang karena models.js asli tidak ada di ZIP.
// API (nama fungsi dan bentuk hasil) sama dengan yang dipakai halaman,
// jadi file asli bisa langsung menimpa file ini tanpa mengubah UI.

export function rentang(dari, sampai) {
  const out = []
  const akhir = Date.parse(`${sampai}T00:00:00Z`)
  for (let t = Date.parse(`${dari}T00:00:00Z`); t <= akhir; t += 864e5) {
    out.push(new Date(t).toISOString().slice(0, 10))
  }
  return out
}

// Ringkasan harian: masuk, keluar, dan saldo kumulatif per tanggal (hari kosong = 0).
export function buatHarian(tx) {
  if (!tx || tx.length === 0) return { rows: [], akhir: null }
  const per = {}
  for (const t of tx) {
    const r = (per[t.tgl] ||= { masuk: 0, keluar: 0 })
    r.masuk += t.masuk || 0
    r.keluar += t.keluar || 0
  }
  const tanggal = Object.keys(per).sort()
  let saldo = 0
  const rows = rentang(tanggal[0], tanggal[tanggal.length - 1]).map((d) => {
    const r = per[d] || { masuk: 0, keluar: 0 }
    saldo += r.masuk - r.keluar
    return { tgl: d, masuk: r.masuk, keluar: r.keluar, saldo }
  })
  return { rows, akhir: rows[rows.length - 1].tgl }
}

// Prediksi pengeluaran harian: Exponential Smoothing + Regresi Linear (OLS).
export function modelPengeluaran(harian, alpha = 0.2) {
  const y = harian.rows.map((r) => r.keluar)
  const n = y.length
  let sx = 0, sy = 0, sxy = 0, sxx = 0
  y.forEach((v, i) => { const x = i + 1; sx += x; sy += v; sxy += x * v; sxx += x * x })
  const den = n * sxx - sx * sx
  const b = n > 1 && den !== 0 ? (n * sxy - sx * sy) / den : 0
  const a = n > 0 ? (sy - b * sx) / n : 0

  let level = y[0] ?? 0
  const baris = harian.rows.map((r, i) => {
    const es = i === 0 ? null : level
    if (i > 0) level = alpha * y[i] + (1 - alpha) * level
    return { tgl: r.tgl, aktual: y[i], es, reg: Math.max(0, a + b * (i + 1)) }
  })
  return { baris, levelAkhir: level, full: { a, b } }
}

// Ukuran akurasi: MAE dan RMSE dari pasangan {aktual, pred}.
export function ukuran(pasangan) {
  const n = pasangan.length
  if (!n) return { mae: 0, rmse: 0 }
  const e = pasangan.map((p) => p.aktual - p.pred)
  return {
    mae: e.reduce((s, v) => s + Math.abs(v), 0) / n,
    rmse: Math.sqrt(e.reduce((s, v) => s + v * v, 0) / n),
  }
}
