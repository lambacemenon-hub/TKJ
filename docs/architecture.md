# Arsitektur LMS Kustom TKJ SMKN 2 Kolaka

Status: rancangan scaffold; belum merupakan deployment produksi.

## Sasaran dan prinsip

LMS kustom berjalan di aplikasi Next.js portal TKJ dan menggunakan Firebase
Authentication untuk identitas serta Firestore sebagai penyimpanan terkelola
yang direncanakan untuk kursus dan progres. Implementasi awal menampilkan materi
dan kuis yang ditentukan di kode aplikasi; progres masih tersimpan lokal di
browser. PWA pendamping dan Auto-Grader merupakan komponen opsional yang
dijalankan terpisah dari portal.

Prinsip desain:

- **Pisahkan bidang kontrol dan bidang lab.** Aplikasi LMS tidak dapat mengakses
  SSH ke sembarang alamat internet. Akses ke lab hanya melalui rute privat dan
  allowlist.
- **Identitas per orang.** Akun belajar.id individual; dilarang memakai akun
  bersama atau membagikan kata sandi perangkat.
- **Least privilege dan minimisasi data.** Grader menggunakan profil kredensial
  layanan tersimpan di secret manager, bukan kredensial router yang dikirim dari
  browser. Jangan tampilkan papan skor publik yang berisi data pribadi.
- **Offline dengan batas yang jelas.** Simpan hanya kiriman yang belum terkirim
  dan data shell statis yang memang boleh diakses offline. Jangan cache token,
  nilai sensitif, atau kredensial.
- **Keamanan progres.** Jangan menerima nilai atau status penyelesaian dari
  browser sebagai bukti asesmen resmi. Simpan progres tersinkron di backend
  dengan Firestore Rules yang membatasi siswa ke datanya sendiri.

## Komponen

| Lapisan | Komponen | Tanggung jawab |
| --- | --- | --- |
| Cloud / hosting | Next.js custom LMS | Katalog kursus, materi, kuis formatif, dan antarmuka siswa/guru |
| Firebase | Authentication + Firestore | Identitas akun; penyimpanan kursus/progres dengan Rules yang ditinjau sebelum diaktifkan |
| Cloud / sekolah | PWA pendamping | App shell dan prototipe pengalaman offline; belum menjadi sumber data LMS |
| Opsional | FastAPI Auto-Grader | Pemeriksaan jaringan baca-saja; tidak diperlukan untuk menjalankan portal |

LMS kustom saat ini belum menyediakan authoring kursus oleh guru, sinkronisasi
progres lintas perangkat, atau penyimpanan kuis di Firestore. Sebelum fitur
tersebut diaktifkan, rancang skema data, validasi sisi server, Firestore Rules,
retensi data, dan audit perubahan. Materi seed kurikulum adalah rancangan lokal,
bukan pengganti dokumen pembelajaran atau rubrik resmi.

## Menjalankan portal

Portal dijalankan langsung dengan Node.js: gunakan `npm run dev` untuk
pengembangan, atau `npm run build` lalu `npm start` untuk menjalankan hasil
produksi. Firebase merupakan layanan eksternal; PWA dan Auto-Grader tidak
diperlukan untuk menjalankan portal.

## Batas kepercayaan dan data

- Firebase Authentication mengelola login portal. Role aplikasi berasal dari
  profil yang terotorisasi; jangan menerima role dari input browser. Jika SSO
  belajar.id ditambahkan, verifikasi token dan domain secara eksak di server;
  domain hanya kandidat role, bukan bukti persetujuan sekolah.
- Simpan hanya identitas minimum yang dibutuhkan. Pisahkan data identitas,
  progres belajar, logbook, dan audit. Batasi retensi serta ekspor data.
- Dapatkan persetujuan orang tua/wali yang tercatat untuk pemrosesan data anak
  sesuai penilaian hukum dan kebijakan sekolah. Berikan kanal untuk hak subjek
  data.
- Catat tindakan administratif dan akses grader tanpa menyimpan password,
  token, isi konfigurasi penuh yang sensitif, atau data pribadi berlebihan.
- Terapkan TLS, enkripsi backup, secret manager, rotasi kredensial, MFA untuk
  administrator, patch berkala, dan uji pemulihan backup.

## PWA dan sinkronisasi

Service worker menyimpan app shell dan materi yang ditandai boleh-offline.
Permintaan API menggunakan network-first dengan respons fallback yang jelas.
Kuis/logbook disimpan di IndexedDB sebagai entri FIFO dengan UUID, timestamp
UNIX, dan status `pending`. Sinkronisasi mengirim satu item per permintaan,
menandai `synced` setelah respons server berhasil, dan menggunakan retry dengan
exponential backoff + jitter. Endpoint server harus idempotent terhadap UUID.
Background Sync hanya peningkatan progresif; sediakan tombol sinkronisasi manual.

## Kurikulum dan penilaian

Seed pada `curriculum/skkni-tkj-mapping.json` adalah rancangan pemetaan lokal
untuk Fase E/F, kode unit SKKNI, Paket UKK 1/3, dan jalur industri. Validasi nama
resmi unit, elemen/kriteria unjuk kerja, paket UKK tahun berjalan, dan silabus
sertifikasi kepada dokumen resmi sebelum digunakan untuk asesmen atau sertifikasi.
Lencana diberikan melalui conditional release setelah memenuhi kriteria
terukur; hindari papan peringkat publik yang mengungkap identitas siswa.

## Anggaran TCO indikatif 3 tahun

Angka berikut adalah **rentang perencanaan**, bukan penawaran vendor atau harga
yang diverifikasi. Nilai dapat berubah karena kurs, pajak, trafik, ukuran file,
dan kebutuhan SLA. Asumsi: satu lingkungan produksi kecil-menengah, 300–600
pengguna, satu node VPS, dan backup terpisah.

| Pos biaya | Asumsi | Estimasi 3 tahun (IDR) |
| --- | --- | ---: |
| Hosting portal dan Auto-Grader | Rp1,0–2,5 juta/bulan | Rp36–90 juta |
| Firebase Auth, Firestore, dan Storage | Bergantung pemakaian dan paket | Belum dihitung |
| Backup, object storage, snapshot | Rp0,25–0,8 juta/bulan | Rp9–28,8 juta |
| Domain, DNS, sertifikat, monitoring dasar | Rp0,2–0,8 juta/tahun | Rp0,6–2,4 juta |
| Pemeliharaan/dukungan operasional | Rp3–10 juta/tahun | Rp9–30 juta |
| Cadangan pembaruan/perbaikan perangkat | sekali selama periode | Rp0–30 juta |
| **Subtotal indikatif** | Tidak termasuk biaya Firebase dan tenaga pengembangan awal | **Rp54,6–181,2 juta** |

Subtotal di atas belum memasukkan biaya Firebase, perangkat lab baru, koneksi
internet sekolah, tenaga pengajar, lisensi konten, dan layanan pihak ketiga.
Gunakan Firebase pricing calculator dan beban uji untuk memperkirakan biaya
Firestore/Storage, lalu hitung ulang TCO sebelum menyetujui anggaran.

## Referensi teknis dan batas verifikasi

- [Next.js App Router](https://nextjs.org/docs/app)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Cloud Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
- [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022)

Rujukan `PP 33/2026` yang disebut dalam brief belum dapat diverifikasi sebagai
Peraturan Pemerintah nasional dari penelusuran katalog BPK saat penyusunan.
Dokumen kepatuhan tidak menganggapnya sebagai dasar hukum sampai nomor, judul,
dan teks resmi dikonfirmasi oleh pihak sekolah/bagian hukum. Checklist merujuk
UU PDP dan menandai bagian yang memerlukan peninjauan hukum.
