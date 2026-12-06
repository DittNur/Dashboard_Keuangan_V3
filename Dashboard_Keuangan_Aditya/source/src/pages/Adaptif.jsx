import { useMemo, useState } from 'react'
import { buatHarian, rentang } from '../lib/models'
import { rp, sum, tgl } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Strip, KepalaHalaman, Lencana, Catatan, Slider } from '../components/Ui'
import { LineChart, BarChart, Donat, WARNA } from '../components/Charts'

const SKENARIO = [
  {
    id: 'ketat',
    nama: 'Mode Hemat Ketat',
    ket: 'Pengeluaran turun 20%, pemasukan tetap',
    val: { ubahMasuk: 0, ubahKeluar: -20, bonus: 0, danaDarurat: 0 },
  },
  {
    id: 'normal',
    nama: 'Kondisi Normal',
    ket: 'Kebiasaan harian tidak berubah dari sekarang',
    val: { ubahMasuk: 0, ubahKeluar: 0, bonus: 0, danaDarurat: 0 },
  },
  {
    id: 'ekstra',
    nama: 'Pemasukan Ekstra',
    ket: 'Pemasukan naik 15%, pengeluaran turun 5%, plus tambahan Rp250rb',
    val: { ubahMasuk: 15, ubahKeluar: -5, bonus: 250000, danaDarurat: 0 },
  },
  {
    id: 'boros',
    nama: 'Liburan Akhir Tahun',
    ket: 'Pengeluaran naik 25% plus belanja tak terduga Rp200rb',
    val: { ubahMasuk: 0, ubahKeluar: 25, bonus: 0, danaDarurat: 200000 },
  },
]

export default function Adaptif({ dataset }) {
  const [sim, setSim] = useLokal('adaptif-simulasi-v3', {
    ubahMasuk: 0,
    ubahKeluar: 0,
    bonus: 0,
    danaDarurat: 0,
  })
  const [skenarioAktif, setSkenarioAktif] = useState('normal')

  const harian = useMemo(() => buatHarian(dataset.tx), [dataset.tx])
  const totalHari = harian.rows.length || 1
  const rataMasuk = Math.round(sum(harian.rows.map((r) => r.masuk)) / totalHari)
  const rataKeluar = Math.round(sum(harian.rows.map((r) => r.keluar)) / totalHari)
  const saldoTerakhir = harian.rows[harian.rows.length - 1]?.saldo ?? 0
  const tglAkhirData = harian.akhir || '2026-11-30'

  const terapkanSkenario = (sk) => {
    setSkenarioAktif(sk.id)
    setSim({ ...sk.val })
  }

  const updateSim = (kunci, nilai) => {
    setSkenarioAktif('custom')
    setSim((prev) => ({ ...prev, [kunci]: nilai }))
  }

  const hasil = useMemo(() => {
    const masukHarianBaru = Math.max(0, Math.round(rataMasuk * (1 + sim.ubahMasuk / 100)))
    const keluarHarianBaru = Math.max(0, Math.round(rataKeluar * (1 + sim.ubahKeluar / 100)))
    const selisihHarianBaru = masukHarianBaru - keluarHarianBaru
    const selisihHarianNormal = rataMasuk - rataKeluar

    // Mulai proyeksi tepat 1 hari setelah data transaksi terakhir hingga 31 Desember 2026
    const tglProyeksi = rentang('2026-12-01', '2026-12-31').filter((d) => d > tglAkhirData)
    const nProyeksi = tglProyeksi.length

    const seriGabungan = [
      ...harian.rows.map((r, idx) => ({
        tgl: r.tgl,
        aktual: r.saldo,
        normal: idx === harian.rows.length - 1 ? r.saldo : null,
        adaptif: idx === harian.rows.length - 1 ? r.saldo : null,
      })),
      ...tglProyeksi.map((d, j) => {
        const hariKe = j + 1
        const titikTengah = Math.max(1, Math.ceil(nProyeksi / 2))
        const efekSekali = hariKe >= titikTengah ? sim.bonus - sim.danaDarurat : 0
        const saldoNormal = saldoTerakhir + selisihHarianNormal * hariKe
        const saldoAdaptif = saldoTerakhir + selisihHarianBaru * hariKe + efekSekali
        return {
          tgl: d,
          aktual: null,
          normal: saldoNormal,
          adaptif: saldoAdaptif,
        }
      }),
    ]

    const saldoAkhirNormal = saldoTerakhir + selisihHarianNormal * nProyeksi
    const saldoAkhirAdaptif = saldoTerakhir + selisihHarianBaru * nProyeksi + (sim.bonus - sim.danaDarurat)
    const selisihAkhir = saldoAkhirAdaptif - saldoAkhirNormal

    // Total Desember = aktual yang sudah tercatat di Desember + sisa proyeksi Desember
    const desAktualRows = harian.rows.filter((r) => r.tgl.startsWith('2026-12'))
    const masukDesAktual = sum(desAktualRows.map((r) => r.masuk))
    const keluarDesAktual = sum(desAktualRows.map((r) => r.keluar))

    const totalMasukDes = masukDesAktual + masukHarianBaru * nProyeksi + sim.bonus
    const totalKeluarDes = keluarDesAktual + keluarHarianBaru * nProyeksi + sim.danaDarurat
    const rasioHemat = totalMasukDes > 0 ? ((totalMasukDes - totalKeluarDes) / totalMasukDes) * 100 : 0

    // Breakdown mingguan dari akhir data hingga 31 Desember
    const mingguan = [
      { label: 'Minggu 1 (1–7 Des)', akhir: '2026-12-07' },
      { label: 'Minggu 2 (8–14 Des)', akhir: '2026-12-14' },
      { label: 'Minggu 3 (15–21 Des)', akhir: '2026-12-21' },
      { label: 'Minggu 4 (22–28 Des)', akhir: '2026-12-28' },
      { label: 'Akhir bulan (29–31 Des)', akhir: '2026-12-31' },
    ]

    const tabelMingguan = mingguan.map((mg) => {
      const titik = [...seriGabungan].reverse().find((s) => s.tgl <= mg.akhir) || seriGabungan[seriGabungan.length - 1]
      const sNormal = titik.normal ?? titik.aktual ?? saldoTerakhir
      const sAdaptif = titik.adaptif ?? titik.aktual ?? saldoTerakhir
      return {
        label: mg.label,
        saldoNormal: sNormal,
        saldoAdaptif: sAdaptif,
        selisih: sAdaptif - sNormal,
      }
    })

    return {
      masukHarianBaru,
      keluarHarianBaru,
      selisihHarianBaru,
      seriGabungan,
      saldoAkhirNormal,
      saldoAkhirAdaptif,
      selisihAkhir,
      totalMasukDes,
      totalKeluarDes,
      rasioHemat,
      tabelMingguan,
      nProyeksi,
    }
  }, [harian, rataMasuk, rataKeluar, saldoTerakhir, tglAkhirData, sim])

  const akhirAktualIdx = harian.rows.length - 1
  const statusKondisi =
    hasil.saldoAkhirAdaptif >= hasil.saldoAkhirNormal + 100000
      ? { teks: 'Sangat sehat: lebih baik dari kondisi normal', jenis: 'hijau' }
      : hasil.saldoAkhirAdaptif >= saldoTerakhir
      ? { teks: 'Stabil: saldo tidak turun', jenis: 'kuning' }
      : { teks: 'Waspada: saldo akan turun', jenis: 'merah' }

  return (
    <>
      <KepalaHalaman
        judul="Simulasi saldo akhir Desember 2026"
        sub={<>Dihitung dari data sampai <b>{tgl(tglAkhirData)}</b>. Ubah pengaturan di bawah, lalu lihat saldo akhir Desember berubah langsung.</>}
        aksi={<Lencana jenis={statusKondisi.jenis}>{statusKondisi.teks}</Lencana>}
      />

      <Strip>
        <Angka
          label="Perkiraan saldo 31 Desember"
          ikon="adaptif"
          nilai={rp(hasil.saldoAkhirAdaptif)}
          warna={hasil.saldoAkhirAdaptif >= saldoTerakhir ? WARNA.hijau : WARNA.oranye}
          catatan={hasil.selisihAkhir === 0 ? 'Sama dengan kondisi normal. Ubah simulasi untuk melihat bedanya.' : `${hasil.selisihAkhir > 0 ? 'Lebih tinggi' : 'Lebih rendah'} ${rp(Math.abs(hasil.selisihAkhir))} dari kondisi normal (${rp(hasil.saldoAkhirNormal)})`}
        />
        <Angka
          label="Selisih uang masuk dan keluar per hari"
          ikon="saldo"
          nilai={`${hasil.selisihHarianBaru >= 0 ? '+' : ''}${rp(hasil.selisihHarianBaru)}`}
          warna={hasil.selisihHarianBaru >= 0 ? WARNA.biru : WARNA.oranye}
          catatan={`Masuk ${rp(hasil.masukHarianBaru)} per hari, keluar ${rp(hasil.keluarHarianBaru)} per hari`}
        />
        <Angka
          label="Perkiraan total pengeluaran Desember"
          ikon="optimasi"
          nilai={rp(hasil.totalKeluarDes)}
          warna={WARNA.ungu}
          catatan={`Total pemasukan ${rp(hasil.totalMasukDes)}. Sisa ${hasil.rasioHemat.toFixed(0)}% dari pemasukan`}
        />
      </Strip>

      <Kartu
        judul="Atur simulasi"
        sub={`Rata-rata sekarang: masuk ${rp(rataMasuk)} dan keluar ${rp(rataKeluar)} per hari. Pilih skenario siap pakai, atau atur sendiri di bawah.`}
        aksi={
          <div className="chip-preset" role="group" aria-label="Skenario cepat">
            {SKENARIO.map((sk) => (
              <button key={sk.id} type="button" title={sk.ket} className={`chip ${skenarioAktif === sk.id ? 'on' : ''}`} aria-pressed={skenarioAktif === sk.id} onClick={() => terapkanSkenario(sk)}>
                {sk.nama}
              </button>
            ))}
          </div>
        }
      >
        <div className="slider-grid">
          <Slider
            judul="Perubahan pemasukan harian"
            lencana={sim.ubahMasuk > 0 ? `+${sim.ubahMasuk}%` : `${sim.ubahMasuk}%`}
            jenisLencana={sim.ubahMasuk > 0 ? 'hijau' : sim.ubahMasuk < 0 ? 'merah' : 'abu'}
            min={-30} max={50} step={5} value={sim.ubahMasuk} warna={WARNA.hijau}
            onChange={(v) => updateSim('ubahMasuk', v)}
            kiri={`Sekarang ${rp(rataMasuk)}/hari`}
            kanan={<>Menjadi <b className="pos">{rp(hasil.masukHarianBaru)}/hari</b></>}
          />
          <Slider
            judul="Perubahan pengeluaran harian"
            lencana={sim.ubahKeluar > 0 ? `+${sim.ubahKeluar}%` : `${sim.ubahKeluar}%`}
            jenisLencana={sim.ubahKeluar < 0 ? 'hijau' : sim.ubahKeluar > 0 ? 'merah' : 'abu'}
            min={-40} max={50} step={5} value={sim.ubahKeluar} warna={WARNA.oranye}
            onChange={(v) => updateSim('ubahKeluar', v)}
            kiri={`Sekarang ${rp(rataKeluar)}/hari`}
            kanan={<>Menjadi <b>{rp(hasil.keluarHarianBaru)}/hari</b></>}
          />
          <Slider
            judul="Pemasukan tambahan di Desember"
            lencana={`+${rp(sim.bonus)}`}
            jenisLencana={sim.bonus > 0 ? 'hijau' : 'abu'}
            min={0} max={1000000} step={50000} value={sim.bonus} warna={WARNA.biru}
            onChange={(v) => updateSim('bonus', v)}
            kiri="Misal: jual item, hadiah, freelance"
            kanan="Rp0 – Rp1.000.000"
            aria="Pemasukan tambahan di Desember"
          />
          <Slider
            judul="Pengeluaran tak terduga"
            lencana={`-${rp(sim.danaDarurat)}`}
            jenisLencana={sim.danaDarurat > 0 ? 'merah' : 'abu'}
            min={0} max={1000000} step={50000} value={sim.danaDarurat} warna={WARNA.ungu}
            onChange={(v) => updateSim('danaDarurat', v)}
            kiri="Misal: servis motor, kebutuhan mendadak"
            kanan="Rp0 – Rp1.000.000"
            aria="Pengeluaran tak terduga"
          />
        </div>
      </Kartu>

      <Kartu judul="Perjalanan saldo sampai akhir Desember" sub="Garis hijau berubah sesuai pengaturan simulasi di atas">
        <LineChart
          x={hasil.seriGabungan.map((s) => s.tgl)}
          tinggi={300}
          garisVertikal={akhirAktualIdx}
          label="Grafik perkiraan saldo sampai akhir Desember"
          seri={[
            { nama: 'Saldo sebenarnya', warna: WARNA.biru, nilai: hasil.seriGabungan.map((s) => s.aktual), tebal: 2.4 },
            { nama: 'Perkiraan jika kebiasaan tetap', warna: WARNA.abu, nilai: hasil.seriGabungan.map((s) => s.normal), putus: true, tebal: 2 },
            { nama: 'Perkiraan sesuai simulasi', warna: WARNA.hijau, nilai: hasil.seriGabungan.map((s) => s.adaptif), tebal: 2.6 },
          ]}
        />
        <Catatan>
          Perkiraan dimulai dari saldo terakhir yang tercatat pada <b>{tgl(tglAkhirData)}</b> (<b>{rp(saldoTerakhir)}</b>), lalu dihitung <b>{hasil.nProyeksi} hari</b> ke depan sampai 31 Desember 2026.
        </Catatan>
      </Kartu>

      <div className="grid g2">
        <Kartu judul="Kondisi normal dan simulasi" sub="Total pemasukan, pengeluaran, dan saldo akhir Desember">
          <BarChart
            kategori={['Total pemasukan', 'Total pengeluaran', 'Saldo akhir 31 Des']}
            seri={[
              {
                nama: 'Kondisi normal',
                warna: WARNA.abu,
                nilai: [
                  hasil.totalMasukDes - (hasil.masukHarianBaru - rataMasuk) * hasil.nProyeksi - sim.bonus,
                  hasil.totalKeluarDes - (hasil.keluarHarianBaru - rataKeluar) * hasil.nProyeksi - sim.danaDarurat,
                  Math.max(0, hasil.saldoAkhirNormal),
                ],
              },
              { nama: 'Hasil simulasi', warna: WARNA.biru, nilai: [hasil.totalMasukDes, hasil.totalKeluarDes, Math.max(0, hasil.saldoAkhirAdaptif)] },
            ]}
          />
        </Kartu>

        <Kartu judul="Pengeluaran dan sisa saldo" sub="Pengeluaran Desember dibandingkan dengan saldo yang tersisa (hasil simulasi)">
          <Donat
            item={[
              { nama: 'Pengeluaran Desember', nilai: hasil.totalKeluarDes, warna: WARNA.oranye },
              { nama: 'Sisa saldo akhir (31 Des)', nilai: Math.max(0, hasil.saldoAkhirAdaptif), warna: WARNA.hijau },
            ]}
            formatNilai={(i) => rp(i.nilai)}
          />
          <Catatan>
            Kalau <b>saldo yang tersisa</b> lebih besar dari pengeluaran satu bulan, keuanganmu cukup aman untuk menutup tahun 2026.
          </Catatan>
        </Kartu>
      </div>

      <Kartu polos judul="Saldo per minggu, Desember 2026" sub="Berubah otomatis setiap kamu mengatur simulasi">
        <div className="gulir">
          <table>
            <thead>
              <tr>
                <th>Periode</th>
                <th className="n">Saldo kondisi normal</th>
                <th className="n">Saldo simulasi</th>
                <th className="n">Selisih</th>
              </tr>
            </thead>
            <tbody>
              {hasil.tabelMingguan.map((row) => (
                <tr key={row.label}>
                  <td><b>{row.label}</b></td>
                  <td className="n redup">{rp(row.saldoNormal)}</td>
                  <td className="n"><b>{rp(row.saldoAdaptif)}</b></td>
                  <td className={`n ${row.selisih >= 0 ? 'pos' : 'neg'}`}>{row.selisih >= 0 ? `+${rp(row.selisih)}` : rp(row.selisih)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Saldo akhir 31 Des 2026</td>
                <td className="n">{rp(hasil.saldoAkhirNormal)}</td>
                <td className="n">{rp(hasil.saldoAkhirAdaptif)}</td>
                <td className={`n ${hasil.selisihAkhir >= 0 ? 'pos' : 'neg'}`}>{hasil.selisihAkhir >= 0 ? `+${rp(hasil.selisihAkhir)}` : rp(hasil.selisihAkhir)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Kartu>
    </>
  )
}
