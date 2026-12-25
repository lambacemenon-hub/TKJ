# PWA pendamping TKJ

PWA ini mockup statis untuk desain/login dan pengalaman offline. Login belum
terhubung ke OIDC; halaman hanya menerima email mockup dan tidak mengirim atau
menyimpan kredensial. Jalankan melalui HTTPS atau `localhost` agar service
worker diizinkan browser.

## Coba lokal

Jalankan server statis Python dari root repository:

```powershell
python -m http.server 8081 --bind 127.0.0.1 --directory pwa-frontend
```

Buka `http://localhost:8081`, masuk ke tautan mockup dasbor, lalu simpan kuis
atau logbook untuk melihat entri `pending` di IndexedDB.

## Integrasi sinkronisasi yang diperlukan

Antrean memakai UUID sebagai idempotency key dan timestamp UNIX (milidetik),
menjaga FIFO, serta menerapkan retry/backoff terbatas. Sebelum mengaktifkan
sinkronisasi production, sediakan endpoint server `POST /api/offline-sync` yang:

- mengautentikasi pengguna dan memverifikasi hak akses kursus/entri;
- memvalidasi payload berdasarkan schema dan ukuran;
- menggunakan UUID sebagai idempotency key untuk mencegah duplikasi;
- mengembalikan 2xx hanya setelah commit data berhasil;
- mengembalikan 4xx permanen untuk payload tidak valid dan 5xx/429 untuk
  kegagalan yang boleh dicoba ulang;
- tidak percaya `studentId`, role, timestamp, atau skor dari body request.

Saat ini endpoint tersebut belum ada; data yang diantrekan tidak akan terkirim
ke server dan tetap berada di perangkat sampai integrasi dibuat.

Service worker hanya cache app shell dan katalog kursus publik eksplisit yang
memberi `Cache-Control: public, max-age=...`; respons API privat tidak disimpan
dan salinan offline kedaluwarsa sesuai `max-age`. Pengujian release masih perlu mencakup
install/update service worker, mode offline, background sync, penghapusan data
perangkat, keyboard/screen reader, zoom 200%, dan kontras.

## Aksesibilitas dan penerimaan

Mockup menyediakan tautan bantuan di lokasi konsisten, header sticky dengan
scroll offset untuk fokus, kontrol keyboard, alternatif pilih-port tanpa
drag-and-drop, target sentuh minimal 44 px, dan autentikasi OIDC tanpa form
password lokal/CAPTCHA teka-teki. Data identitas sebaiknya berasal dari sesi
terverifikasi sehingga tidak diminta ulang saat menulis logbook.

Ini belum merupakan sertifikasi WCAG 2.2 AA. Uji kontras, zoom 200%, reflow,
screen reader, keyboard dan enam kriteria WCAG pada checklist kepatuhan sebelum
rilis. Target SUS >= 72 perlu diukur bersama siswa/guru perwakilan; belum ada
hasil SUS untuk mockup ini.
