# Keuangan Aditya (redesign)

Jalankan:
    cd source
    npm install
    npm run dev        # pengembangan
    npm run build      # hasil: source/dist/index.html (satu file)
    npm test           # cek cepat model

Hasil build siap pakai juga ada di dist/index.html (bisa dibuka langsung).

PENTING: ZIP awal tidak berisi src/lib/models.js, src/lib/format.js, src/lib/useLokal.js.
Ketiganya disusun ulang dengan API yang sama. Jika kamu punya file aslinya,
timpa ketiga file itu agar rumus prediksi persis seperti aslinya (UI tidak perlu diubah).
