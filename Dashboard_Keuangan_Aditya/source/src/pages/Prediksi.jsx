import { useMemo, useState } from 'react'
import { buatHarian, modelPengeluaran, rentang, ukuran } from '../lib/models'
import { rp, tgl, sum } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Strip, KepalaHalaman, PilihBulan, Lencana, Catatan, Kosong } from '../components/Ui'
import { LineChart, WARNA } from '../components/Charts'

const AMBANG_DEKAT = 10000, AMBANG_SEDANG = 25000

const Gap = ({ aktual, pred }) => {
  if (aktual == null || pred == null) return <td className="n">-</td>
  const g = aktual - pred, a = Math.abs(g)
  const jenis = a <= AMBANG_DEKAT ? 'hijau' : a <= AMBANG_SEDANG ? 'kuning' : 'merah'
  return <td className="n"><span className="gap">{g > 0 ? '+' : g < 0 ? '-' : ''}{rp(a)}</span> <Lencana jenis={jenis}>{jenis === 'hijau' ? 'tepat' : jenis === 'kuning' ? 'cukup' : 'meleset'}</Lencana></td>
}

export default function Prediksi({ dataset }) {
  const [alpha, setAlpha] = useLokal('alpha', 0.2)
  const [bulan, setBulan] = useState('all')
  const [aktualDes, setAktualDes] = useLokal('aktual-desember', {})

  const harian = useMemo(() => buatHarian(dataset.tx), [dataset.tx])
  const m = useMemo(() => modelPengeluaran(harian, alpha), [harian, alpha])

  const tglAkhirData = harian.akhir || '2026-12-10'
  // Sisa tanggal Desember setelah tanggal transaksi terakhir di dataset
  const sisaDesember = useMemo(
    () => rentang('2026-12-01', '2026-12-31').filter((d) => d > tglAkhirData),
    [tglAkhirData]
  )

  const N = m.baris.length
  const sisaPred = sisaDesember.map((d, j) => ({
    tgl: d,
    es: m.levelAkhir,
    reg: Math.max(0, m.full.a + m.full.b * (N + 1 + j)),
  }))

  const x = [...m.baris.map((b) => b.tgl), ...sisaPred.map((d) => d.tgl)]
  const aktualSeri = [...m.baris.map((b) => b.aktual), ...sisaPred.map((d) => aktualDes[d.tgl] ?? null)]
  const esSeri = [...m.baris.map((b) => b.es), ...sisaPred.map((d) => d.es)]
  const regSeri = [...m.baris.map((b) => b.reg), ...sisaPred.map((d) => d.reg)]

  // Evaluasi akurasi model dari 1 Oktober 2026 sampai data aktual terakhir (termasuk input manual Desember jika ada)
  const rentangUji = useMemo(() => {
    const dariHistori = m.baris.filter((b) => b.tgl >= '2026-10-01' && b.es != null)
    const dariInputManual = sisaPred
      .filter((d) => aktualDes[d.tgl] != null)
      .map((d) => ({ tgl: d.tgl, aktual: aktualDes[d.tgl], es: d.es, reg: d.reg }))
    return [...dariHistori, ...dariInputManual]
  }, [m.baris, sisaPred, aktualDes])

  const ukES = ukuran(rentangUji.map((b) => ({ aktual: b.aktual, pred: b.es })))
  const ukReg = ukuran(rentangUji.map((b) => ({ aktual: b.aktual, pred: b.reg })))
  const dekat = (k) => rentangUji.filter((b) => Math.abs(b.aktual - b[k]) <= AMBANG_DEKAT).length

  const esLebihBaik = ukES.mae <= ukReg.mae
  const modelTerbaik = esLebihBaik ? 'Exponential Smoothing' : 'Regresi Linear'
  const selisihMae = Math.abs(ukES.mae - ukReg.mae)

  // Total pengeluaran Desember = Aktual Desember yang sudah tercatat + Prediksi sisa tanggal Desember
  const aktualDesTercatat = sum(m.baris.filter((b) => b.tgl.startsWith('2026-12')).map((b) => b.aktual))
  const totalDesES = aktualDesTercatat + sum(sisaPred.map((d) => d.es))
  const totalDesReg = aktualDesTercatat + sum(sisaPred.map((d) => d.reg))

  const semuaBaris = [
    ...m.baris.filter((b) => b.es != null),
    ...sisaPred.map((d) => ({ tgl: d.tgl, aktual: aktualDes[d.tgl] ?? null, es: d.es, reg: d.reg, proyeksi: true })),
  ]

  const barisTabel =
    bulan === 'all'
      ? semuaBaris.filter((b) => b.tgl >= '2026-10-01')
      : semuaBaris.filter((b) => b.tgl.startsWith(bulan))

  const terisi = barisTabel.filter((b) => b.aktual != null)
  const tglAkhirEvaluasi = rentangUji.length > 0 ? rentangUji[rentangUji.length - 1].tgl : tglAkhirData

  return (
    <>
      <KepalaHalaman
        judul="Prediksi pengeluaran Desember 2026"
        sub={<>Dihitung dari data <b>1 Okt – {tgl(tglAkhirEvaluasi)}</b> untuk memperkirakan <b>{sisaPred.length} hari</b> yang tersisa di bulan Desember.</>}
        aksi={<Lencana jenis="hijau">Paling akurat: {modelTerbaik}</Lencana>}
      />

      <Strip>
        <Angka
          label="Perkiraan pengeluaran Desember (Exponential Smoothing)"
          ikon="prediksi"
          nilai={rp(totalDesES)}
          warna={WARNA.oranye}
          catatan={`Sudah terpakai ${rp(aktualDesTercatat)} + perkiraan ${sisaPred.length} hari sisa (${rp(m.levelAkhir)} per hari)`}
        />
        <Angka
          label="Perkiraan pengeluaran Desember (Regresi Linear)"
          ikon="prediksi"
          nilai={rp(totalDesReg)}
          warna={WARNA.biru}
          catatan={`Pengeluaran harian cenderung ${m.full.b < 0 ? 'turun' : 'naik'} ${rp(Math.abs(m.full.b))} setiap hari`}
        />
        <Angka
          label="Metode yang paling akurat"
          ikon="info"
          nilai={modelTerbaik}
          warna={WARNA.hijau}
          catatan={`Rata-rata meleset ${rp(Math.min(ukES.mae, ukReg.mae))} per hari, lebih akurat ${rp(selisihMae)} dari metode lain`}
          kecil
        />
      </Strip>

      <div className="grid g2">
        <Kartu
          judul="Exponential Smoothing"
          sub="Perkiraan harian diambil dari pengeluaran terbaru. Data yang lebih baru dihitung lebih berpengaruh."
          aksi={
            <label className="ctl">
              <span>Kepekaan: {alpha.toFixed(2).replace('.', ',')}</span>
              <input type="range" min="0.1" max="0.9" step="0.05" value={alpha} onChange={(e) => setAlpha(+e.target.value)} aria-label="Kepekaan terhadap data terbaru" />
            </label>
          }
        >
          <LineChart
            x={x}
            garisVertikal={N - 1}
            label="Exponential Smoothing"
            seri={[
              { nama: 'Pengeluaran sebenarnya', warna: WARNA.oranye, nilai: aktualSeri, tebal: 1.6 },
              { nama: 'Prediksi Exponential Smoothing', warna: WARNA.navy, nilai: esSeri, tebal: 2.2 },
            ]}
          />
          <Catatan>
            Garis putus-putus menandai hari terakhir yang datanya sudah ada (<b>{tgl(tglAkhirData)}</b>). Bagian di sebelah kanannya adalah perkiraan untuk sisa Desember. Geser kepekaan ke kanan agar prediksi lebih cepat mengikuti pengeluaran terbaru.
          </Catatan>
        </Kartu>

        <Kartu judul="Regresi Linear" sub="Garis lurus yang menunjukkan arah naik atau turunnya pengeluaran harian">
          <LineChart
            x={x}
            garisVertikal={N - 1}
            label="Regresi Linear"
            seri={[
              { nama: 'Pengeluaran sebenarnya', warna: WARNA.biru, nilai: aktualSeri, tebal: 1.6 },
              { nama: 'Prediksi Regresi Linear', warna: WARNA.navy, nilai: regSeri, tebal: 2.2 },
            ]}
          />
          <Catatan>
            Garis ini dihitung dari seluruh data transaksi, lalu diperpanjang untuk sisa Desember 2026.
          </Catatan>
        </Kartu>
      </div>

      <Kartu
        polos
        judul="Seberapa akurat prediksinya"
        sub={`Prediksi dibandingkan dengan pengeluaran sebenarnya selama ${rentangUji.length} hari (1 Okt – ${tgl(tglAkhirEvaluasi)})`}
      >
        <div className="gulir">
          <table>
            <thead>
              <tr>
                <th>Metode</th>
                <th className="n">Rata-rata meleset per hari (MAE)</th>
                <th className="n">Meleset besar (RMSE)</th>
                <th className="n">Hari yang meleset ≤ {rp(AMBANG_DEKAT)}</th>
                <th className="n">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>Exponential Smoothing</b></td>
                <td className="n">{rp(ukES.mae)}</td>
                <td className="n">{rp(ukES.rmse)}</td>
                <td className="n">{dekat('es')} dari {rentangUji.length} hari</td>
                <td className="n"><Lencana jenis={esLebihBaik ? 'hijau' : 'abu'}>{esLebihBaik ? 'Paling akurat' : 'Pembanding'}</Lencana></td>
              </tr>
              <tr>
                <td><b>Regresi Linear</b></td>
                <td className="n">{rp(ukReg.mae)}</td>
                <td className="n">{rp(ukReg.rmse)}</td>
                <td className="n">{dekat('reg')} dari {rentangUji.length} hari</td>
                <td className="n"><Lencana jenis={!esLebihBaik ? 'hijau' : 'abu'}>{!esLebihBaik ? 'Paling akurat' : 'Pembanding'}</Lencana></td>
              </tr>
            </tbody>
          </table>
        </div>
        <Catatan>
          Dari <b>{rentangUji.length} hari</b> yang diuji, <b>{modelTerbaik}</b> paling akurat: rata-rata meleset <b>{rp(Math.min(ukES.mae, ukReg.mae))} per hari</b>. Pakai metode ini sebagai acuan untuk sisa Desember 2026. MAE adalah rata-rata selisih prediksi dengan kenyataan. RMSE mirip, tetapi lebih berat menghitung selisih yang besar. Makin kecil, makin baik.
        </Catatan>
      </Kartu>

      <Kartu
        polos
        judul="Prediksi dan pengeluaran sebenarnya per hari"
        sub="Untuk tanggal Desember yang belum tercatat, isi kolom “Sebenarnya” setelah harinya lewat. Penilaian akurasi di atas ikut diperbarui."
        aksi={<PilihBulan value={bulan} onChange={setBulan} termasukDesember />}
      >
        {barisTabel.length === 0 ? (
          <Kosong judul="Belum ada data untuk bulan ini" teks="Pilih bulan lain atau impor data yang mencakup periode ini." />
        ) : (
          <div className="gulir tinggi">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th className="n">Sebenarnya</th>
                  <th className="n">Prediksi Smoothing</th>
                  <th className="n">Selisih Smoothing</th>
                  <th className="n">Prediksi Regresi</th>
                  <th className="n">Selisih Regresi</th>
                </tr>
              </thead>
              <tbody>
                {barisTabel.map((b) => (
                  <tr key={b.tgl}>
                    <td>
                      <span className="tx-ket">{tgl(b.tgl)}{b.proyeksi && <Lencana jenis="abu">perkiraan</Lencana>}</span>
                    </td>
                    <td className="n">
                      {b.proyeksi ? (
                        <input
                          className="angka-in"
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="isi"
                          aria-label={`Pengeluaran sebenarnya ${tgl(b.tgl)}`}
                          value={aktualDes[b.tgl] ?? ''}
                          onChange={(e) => {
                            const v = e.target.value
                            setAktualDes((s) => {
                              const n = { ...s }
                              if (v === '') delete n[b.tgl]
                              else n[b.tgl] = +v
                              return n
                            })
                          }}
                        />
                      ) : (
                        rp(b.aktual)
                      )}
                    </td>
                    <td className="n">{rp(b.es)}</td>
                    <Gap aktual={b.aktual} pred={b.es} />
                    <td className="n">{rp(b.reg)}</td>
                    <Gap aktual={b.aktual} pred={b.reg} />
                  </tr>
                ))}
              </tbody>
              {terisi.length > 0 && (
                <tfoot>
                  <tr>
                    <td>Total {terisi.length} hari</td>
                    <td className="n">{rp(sum(terisi.map((b) => b.aktual)))}</td>
                    <td className="n">{rp(sum(terisi.map((b) => b.es)))}</td>
                    <td className="n">{rp(sum(terisi.map((b) => b.aktual - b.es)))}</td>
                    <td className="n">{rp(sum(terisi.map((b) => b.reg)))}</td>
                    <td className="n">{rp(sum(terisi.map((b) => b.aktual - b.reg)))}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
        <Catatan>Selisih = pengeluaran sebenarnya dikurangi prediksi. Tanda + berarti pengeluaran sebenarnya lebih besar dari prediksi, tanda − berarti lebih kecil.</Catatan>
      </Kartu>
    </>
  )
}
