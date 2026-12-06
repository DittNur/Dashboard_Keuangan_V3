import { useMemo, useState } from 'react'
import { rp, sum } from '../lib/format'
import { useLokal } from '../lib/useLokal'
import { Kartu, Angka, Strip, KepalaHalaman, PilihBulan, Lencana, Catatan, Slider } from '../components/Ui'
import { BarChart, Cincin, WARNA } from '../components/Charts'

const POS_KELUAR = [
  { k: 'Jajan/Makanan', warna: WARNA.oranye, defaultPotong: 25, ket: 'Kopi, makan di luar, camilan' },
  { k: 'Transport', warna: WARNA.biru, defaultPotong: 15, ket: 'Bensin, parkir, ongkos' },
  { k: 'Kebutuhan', warna: WARNA.ungu, defaultPotong: 10, ket: 'Potong rambut, server, keperluan harian' },
]

const PRESET = [
  { id: 'santai', nama: 'Hemat Santai', pot: { 'Jajan/Makanan': 15, Transport: 10, Kebutuhan: 5 } },
  { id: 'seimbang', nama: 'Seimbang (Rekomendasi)', pot: { 'Jajan/Makanan': 25, Transport: 15, Kebutuhan: 10 } },
  { id: 'agresif', nama: 'Kejar Target', pot: { 'Jajan/Makanan': 40, Transport: 20, Kebutuhan: 15 } },
]

export default function Optimasi({ dataset }) {
  const [bulan, setBulan] = useState('all')
  const [potong, setPotong] = useLokal(
    'optimasi-potong-v2',
    Object.fromEntries(POS_KELUAR.map((p) => [p.k, p.defaultPotong]))
  )

  const targetObj = dataset.tab.find((t) => t.jenis === 'Target')
  const targetDefault = targetObj ? targetObj.jumlah : 1000000
  const tabunganAwal = sum(dataset.tab.filter((t) => t.jenis === 'Setoran').map((t) => t.jumlah))
  const [target, setTarget] = useLokal('optimasi-target-v2', targetDefault)

  const tx = useMemo(
    () => dataset.tx.filter((t) => bulan === 'all' || t.tgl.startsWith(bulan)),
    [dataset.tx, bulan]
  )

  const jumlahBulan = useMemo(() => {
    if (bulan !== 'all') return 1
    const unikBulan = new Set(dataset.tx.map((t) => t.tgl.slice(0, 7)))
    return Math.max(1, unikBulan.size)
  }, [dataset.tx, bulan])

  const masuk = sum(tx.map((t) => t.masuk))
  const keluar = sum(tx.map((t) => t.keluar))
  const sisaAktual = masuk - keluar

  const baris = POS_KELUAR.map((p) => {
    const aktual = sum(tx.filter((t) => t.kat === p.k).map((t) => t.keluar))
    const persen = potong[p.k] ?? p.defaultPotong
    const hemat = Math.round((aktual * persen) / 100)
    const setelah = aktual - hemat
    return { ...p, aktual, persen, hemat, setelah }
  })

  const totalHemat = sum(baris.map((b) => b.hemat))
  const keluarBaru = keluar - totalHemat
  const sisaBaru = masuk - keluarBaru
  const hematPerBulan = totalHemat / jumlahBulan
  const sisaPerBulanBaru = sisaBaru / jumlahBulan

  const kekuranganTarget = Math.max(0, target - tabunganAwal)
  const estimasiBulan =
    kekuranganTarget === 0
      ? 0
      : sisaPerBulanBaru > 0
      ? Math.ceil(kekuranganTarget / sisaPerBulanBaru)
      : null

  const totalSaldoProyeksi = tabunganAwal + sisaBaru
  const persenTarget = Math.min(100, (totalSaldoProyeksi / Math.max(1, target)) * 100)

  const terapkanPreset = (preset) => {
    setPotong({ ...preset.pot })
  }

  const prioritas = [...baris].sort((a, b) => b.aktual - a.aktual)[0]
  const presetAktif = PRESET.find((pr) => POS_KELUAR.every((p) => (potong[p.k] ?? p.defaultPotong) === pr.pot[p.k]))?.id

  return (
    <>
      <KepalaHalaman
        judul="Optimasi pengeluaran"
        sub="Geser persentase hemat tiap kategori untuk melihat berapa uang yang bisa disimpan dan kapan target tabungan tercapai."
        aksi={<PilihBulan value={bulan} onChange={setBulan} termasukDesember />}
      />

      <Strip>
        <Angka
          label={bulan === 'all' ? 'Total uang yang bisa dihemat' : 'Uang yang bisa dihemat bulan ini'}
          ikon="tabungan"
          nilai={rp(totalHemat)}
          warna={WARNA.hijau}
          catatan={bulan === 'all' ? `Rata-rata ${rp(hematPerBulan)} per bulan` : `Pengeluaran turun dari ${rp(keluar)} menjadi ${rp(keluarBaru)}`}
        />
        <Angka
          label="Sisa uang setelah berhemat"
          ikon="saldo"
          nilai={rp(sisaBaru)}
          warna={sisaBaru >= 0 ? WARNA.biru : WARNA.oranye}
          catatan={`Sebelumnya ${rp(sisaAktual)}, ${sisaBaru >= sisaAktual ? 'bertambah' : 'berkurang'} ${rp(Math.abs(sisaBaru - sisaAktual))}`}
        />
        <Angka
          label="Target tabungan tercapai dalam"
          ikon="optimasi"
          nilai={kekuranganTarget === 0 ? 'Sudah tercapai' : estimasiBulan == null ? 'Belum bisa dihitung' : `${estimasiBulan} bulan`}
          warna={WARNA.ungu}
          catatan={estimasiBulan == null && kekuranganTarget > 0 ? 'Sisa uang per bulan belum positif, tambah persentase hemat.' : `Target ${rp(target)} · tabungan saat ini ${rp(tabunganAwal)}`}
        />
      </Strip>

      <div className="grid g-7-5">
        <Kartu
          judul="Simulasi hemat"
          sub="Tentukan berapa persen tiap kategori ingin dihemat"
          aksi={
            <div className="chip-preset" role="group" aria-label="Preset penghematan">
              {PRESET.map((pr) => (
                <button key={pr.id} type="button" className={`chip ${presetAktif === pr.id ? 'on' : ''}`} aria-pressed={presetAktif === pr.id} onClick={() => terapkanPreset(pr)}>
                  {pr.nama}
                </button>
              ))}
            </div>
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            {baris.map((b) => (
              <Slider
                key={b.k}
                judul={<>{b.k} <span className="redup" style={{ fontWeight: 500 }}>({rp(b.aktual)})</span></>}
                lencana={`-${b.persen}%`}
                jenisLencana={b.persen >= 30 ? 'hijau' : b.persen > 0 ? 'kuning' : 'abu'}
                min={0} max={60} step={5}
                value={b.persen}
                onChange={(v) => setPotong((s) => ({ ...s, [b.k]: v }))}
                warna={b.warna}
                aria={`Persentase hemat ${b.k}`}
                kiri={b.ket}
                kanan={<>Hemat <b className="pos">{rp(b.hemat)}</b>, jadi <b>{rp(b.setelah)}</b></>}
              />
            ))}
          </div>
          {prioritas && prioritas.aktual > 0 && (
            <Catatan>
              Pengeluaran terbesarmu ada di <b>{prioritas.k}</b> ({rp(prioritas.aktual)}), jadi berhemat di sini paling terasa dampaknya.
            </Catatan>
          )}
        </Kartu>

        <Kartu judul="Dampaknya ke target" sub="Pengeluaran sebelum dan sesudah berhemat">
          <div className="target" style={{ marginBottom: 18 }}>
            <Cincin persen={persenTarget} warna={WARNA.ungu} ukuran={128} sub="dari target" />
            <dl className="kv">
              <div>
                <dt>Target tabungan</dt>
                <dd style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="redup">Rp</span>
                  <input type="number" min="100000" step="100000" className="angka-in lebar" value={target} onChange={(e) => setTarget(Math.max(0, Number(e.target.value) || 0))} aria-label="Target tabungan" />
                </dd>
              </div>
              <div><dt>Tabungan + sisa uang</dt><dd className="ungu">{rp(totalSaldoProyeksi)}</dd></div>
              <div><dt>Pengeluaran</dt><dd>{rp(keluar)} → <span className="pos">{rp(keluarBaru)}</span></dd></div>
              <div><dt>Sisa uang per bulan</dt><dd className={sisaPerBulanBaru >= 0 ? 'pos' : 'neg'}>{rp(sisaPerBulanBaru)}</dd></div>
            </dl>
          </div>
          <BarChart
            tinggi={230}
            kategori={baris.map((b) => b.k)}
            seri={[
              { nama: 'Sekarang', warna: WARNA.oranye, nilai: baris.map((b) => b.aktual) },
              { nama: 'Setelah berhemat', warna: WARNA.hijau, nilai: baris.map((b) => b.setelah) },
            ]}
          />
        </Kartu>
      </div>

      <Kartu polos judul="Rincian hemat per kategori" sub="Anggaran tiap kategori sebelum dan sesudah berhemat">
        <div className="gulir">
          <table>
            <thead>
              <tr>
                <th>Kategori</th>
                <th className="n">Pengeluaran sekarang</th>
                <th className="n">Hemat (%)</th>
                <th className="n">Hemat (Rp)</th>
                <th className="n">Anggaran baru</th>
                <th className="n">Maks. per hari</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.k}>
                  <td><b>{b.k}</b><div className="redup" style={{ fontSize: 12 }}>{b.ket}</div></td>
                  <td className="n">{rp(b.aktual)}</td>
                  <td className="n"><Lencana jenis={b.persen > 0 ? 'hijau' : 'abu'}>-{b.persen}%</Lencana></td>
                  <td className="n pos">{rp(b.hemat)}</td>
                  <td className="n"><b>{rp(b.setelah)}</b></td>
                  <td className="n redup">{rp(Math.round((b.setelah / jumlahBulan) / 30))}/hari</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total pengeluaran</td>
                <td className="n">{rp(keluar)}</td>
                <td className="n">-{keluar > 0 ? Math.round((totalHemat / keluar) * 100) : 0}%</td>
                <td className="n pos">{rp(totalHemat)}</td>
                <td className="n">{rp(keluarBaru)}</td>
                <td className="n">{rp(Math.round((keluarBaru / jumlahBulan) / 30))}/hari</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <Catatan>
          Cara hitung: <b>Hemat = pengeluaran sekarang × persen hemat</b>. <b>Anggaran baru = pengeluaran sekarang − hemat</b>.
        </Catatan>
      </Kartu>
    </>
  )
}
