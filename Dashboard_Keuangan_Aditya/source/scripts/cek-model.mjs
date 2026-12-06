// Cek cepat: npm test
import { buatHarian, modelPengeluaran, rentang, ukuran } from '../src/lib/models.js'
import { rp, tgl } from '../src/lib/format.js'
import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync(new URL('../src/data/data.json', import.meta.url)))
const h = buatHarian(data.tx)
const m = modelPengeluaran(h, 0.2)
const uji = m.baris.filter((b) => b.es != null)
const u = ukuran(uji.map((b) => ({ aktual: b.aktual, pred: b.es })))
const cek = (nama, ok) => { console.log(`${ok ? 'OK  ' : 'GAGAL'} ${nama}`); if (!ok) process.exitCode = 1 }

cek('rentang inklusif', rentang('2026-12-01', '2026-12-03').length === 3)
cek('saldo akhir = total masuk - keluar', h.rows.at(-1).saldo === data.tx.reduce((s, t) => s + t.masuk - t.keluar, 0))
cek('hari pertama ES kosong', m.baris[0].es === null)
cek('MAE valid', Number.isFinite(u.mae) && u.mae >= 0)
cek('format rupiah', rp(1250000) === 'Rp1.250.000' && tgl('2026-12-06') === '6 Des 2026')
