# Cara mengaktifkan login dan daftar (Supabase)

Setiap orang yang daftar punya akun sendiri dan data keuangan sendiri. Aditya masuk dengan akun Aditya, lalu hanya melihat data Aditya.

## 1. Buat project Supabase (gratis)
1. Buka https://supabase.com, daftar, lalu klik **New project**.
2. Isi nama project dan password database (simpan). Pilih region terdekat (Singapore). Tunggu sampai siap.

## 2. Buat tabel dan aturan keamanan
1. Di Supabase buka **SQL Editor**, lalu **New query**.
2. Salin seluruh isi file `supabase/schema.sql`, tempel, klik **Run**.
3. Hasilnya "Success". Tabel `keuangan_user` dibuat dengan aturan: tiap akun hanya bisa membaca dan mengubah barisnya sendiri.

## 3. Ambil dua nilai penghubung
Buka **Project Settings, lalu API** (atau **API Keys**), salin:
- **Project URL**
- **anon public key** (kunci publik). Jangan pernah pakai `service_role`.

## 4. Pengaturan email
Buka **Authentication, lalu Providers, lalu Email**.
- **Confirm email** aktif: orang baru harus klik tautan di email sebelum bisa masuk (lebih aman).
- **Confirm email** mati: langsung bisa masuk setelah daftar (lebih mudah untuk uji coba).

Buka **Authentication, lalu URL Configuration**, isi **Site URL** dengan alamat Vercel-mu (contoh `https://nama-situs.vercel.app`) agar tautan konfirmasi mengarah ke situsmu.

## 5. Jalankan di komputer
1. Di folder `source`, salin `.env.example` menjadi `.env`.
2. Isi:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=kunci-anon-publik
   ```
3. `npm install`, lalu `npm run dev`.

## 6. Pasang di Vercel
1. Vercel, project-mu, **Settings, lalu Environment Variables**.
2. Tambah `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dengan nilai yang sama.
3. **Deployments, lalu Redeploy** (variabel baru hanya terbaca setelah build ulang).

## Catatan
- Akun baru mulai kosong. Pemilik akun bisa import Excel, tambah transaksi, atau pakai data contoh.
- Data lama di browser dari versi sebelumnya bisa dipindahkan lewat tombol di layar awal akun kosong (hanya muncul di browser yang menyimpannya).
- Belum ada fitur lupa kata sandi.
- Pengaturan slider (alpha, target) tersimpan per akun di browser, belum ikut tersimpan di server.
