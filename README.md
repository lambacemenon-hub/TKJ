# Portal TKJ SMKN 2 Kolaka

Portal jurusan TKJ berbasis Next.js 16, React 19, Firebase Authentication,
Cloud Firestore, dan Google Drive. Portal berjalan langsung dengan Node.js;
Auto-Grader dan PWA di repository ini merupakan prototipe terpisah.

## Peran dan akses

- **Admin** dan **Kepala Program** dapat mengelola konten admin, inventaris,
  PKL, serta akun pengguna.
- **Guru** dan **Kepala Sekolah** dapat membaca halaman admin. Editor LMS belum
  tersedia; konten LMS saat ini berasal dari kode aplikasi.
- **Kepala Bengkel** dapat membaca halaman admin dan mengelola aset inventaris;
  halaman lain bersifat baca-saja.
- Siswa kelas X/XI hanya mendapat menu LMS. Siswa kelas XII mendapat menu LMS,
  PKL, dan UKK; halaman UKK siswa belum diimplementasikan.
- Akun siswa baru menggunakan email `<NIS/NISN>@siswa.tkj` dan password awal
  NIS/NISN. Daftar **Semua pengguna** tidak menampilkan akun siswa; data siswa
  ada di tab **Siswa**.

Hak akses juga diperiksa di Firestore Rules dan API server, bukan hanya dengan
menyembunyikan tombol. Aturan Firestore aktif di project
`tkj-smkn-2-kolaka`. Untuk deploy perubahan aturan berikutnya:

```powershell
firebase deploy --only firestore:rules --project tkj-smkn-2-kolaka
```

## LMS kustom TKJ

LMS dibangun di portal Next.js yang sudah ada dan menggunakan Firebase
Authentication untuk akun siswa. Materi kursus dan kuis awal berada di
`src/lib/lms/courses.ts`; progres per siswa saat ini disimpan di browser dan
belum tersinkron ke perangkat lain atau Firestore. Siswa kelas X/XI masuk ke
LMS setelah login; siswa kelas XII masuk ke PKL.

### Menjalankan aplikasi lokal

1. Siapkan konfigurasi Firebase aplikasi di `.env.local`. Jangan commit file
   environment atau rahasia.
2. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.
3. Masuk dengan akun Firebase yang mempunyai role `Siswa`, buka menu **LMS**,
   pilih kursus, pelajari materi, dan jawab kuis formatif.

Portal dapat dijalankan dan dibangun langsung dengan Node.js/npm; layanan
pendukung tidak diperlukan untuk menggunakan LMS. Kode Auto-Grader dan PWA
pendamping tetap tersedia secara terpisah. Sebelum produksi, tinjau
autentikasi, Firestore Rules, TLS, backup, dan audit. Progres LMS belum
tersinkron dan pengelolaan kursus oleh guru belum tersedia.

### Modul Praktik Kerja Lapangan

Menu **PKL** pada portal siswa menyediakan pencarian mitra, pengajuan dan
pembatalan pengajuan yang masih menunggu, jurnal harian, check-in/check-out,
riwayat kehadiran, nilai industri/sekolah, serta cetak pratinjau sertifikat dan
rapor. Admin dapat membuka **PKL** dari dashboard admin (`/admin/pkl`) untuk
mengelola mitra, meninjau pengajuan dan jurnal, memantau siswa, serta mengisi
penilaian. Tabel pengajuan memiliki filter dan pengurutan per kolom. Siswa yang
disetujui dapat diberi nama pembimbing sekolah, lalu daftar siswa disetujui
dapat diunduh sebagai PDF mengikuti filter aktif. Logo provinsi, sekolah, dan
jurusan untuk kop PDF diatur melalui halaman **Pengaturan** (`/admin/settings`),
terpisah dari **Input Profil**. Pengelolaan PKL tersedia hanya untuk role
`Admin` dan `Kepala Program`; role workspace lainnya hanya dapat membaca.
Siswa kelas X/XI tidak memiliki akses PKL. Setelah login, siswa kelas XII dengan
pengajuan disetujui langsung membuka tab absensi; siswa tanpa pengajuan
disetujui membuka tab pengajuan.

Data PKL disimpan di Firestore pada koleksi `pklMitra`, `pklPengajuan`,
`pklPenempatan`, `pklJurnal`, `pklAbsensi`, `pklNilaiIndustri`, dan
`pklNilaiSekolah`. Tidak ada data contoh otomatis: tambahkan mitra pertama dari
halaman admin. Rules aktif membatasi data siswa ke pemiliknya dan pengelolaan
PKL ke staf terotorisasi. Staf PKL hanya dapat membaca profil siswa yang
memiliki penempatan untuk mengambil jenis kelamin pada PDF; data pengajuan lama
tanpa penempatan mungkin tidak memiliki informasi tersebut. Pengajuan baru
menyimpan jenis kelamin dari profil siswa. Absensi mencatat waktu server,
tetapi tidak memverifikasi lokasi atau kehadiran fisik siswa.

## Google Drive untuk foto profil

Foto diunggah oleh backend menggunakan satu akun Google resmi sekolah. Admin hanya melakukan otorisasi akun itu satu kali saat setup; setelah terkunci, semua admin dapat mengunggah tanpa memilih atau menghubungkan akun Google. Foto yang digunakan pada halaman profil dibagikan secara publik.

Foto Drive disajikan melalui endpoint aplikasi agar browser tidak memblokir respons lintas-situs Google Drive. Endpoint hanya meneruskan file gambar publik yang sesuai batas ukuran foto.

### Konfigurasi server

1. Di Google Cloud Console, aktifkan **Google Drive API**, siapkan OAuth consent screen, lalu buat OAuth client bertipe **Web application**.
2. Tambahkan redirect URI yang persis cocok dengan `GOOGLE_DRIVE_REDIRECT_URI`, contohnya `http://localhost:3000/api/admin/drive/callback` untuk lokal dan URL callback production untuk deployment. Gunakan host yang sama persis saat membuka aplikasi: jika membuka `http://127.0.0.1:3000`, redirect URI lokal juga harus memakai `127.0.0.1`.
3. Siapkan service account Firebase untuk backend dengan hak baca/tulis Firestore dan unduh JSON key. Encode seluruh isi file JSON ke Base64, misalnya di PowerShell:

   ```powershell
   [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((Get-Content .\service-account.json -Raw)))
   ```

4. Tambahkan rahasia berikut ke `.env.local` untuk lokal dan ke secret environment hosting untuk production:

```env
GOOGLE_DRIVE_CLIENT_ID=your-oauth-client-id.apps.googleusercontent.com
GOOGLE_DRIVE_CLIENT_SECRET=your-oauth-client-secret
GOOGLE_DRIVE_REDIRECT_URI=http://localhost:3000/api/admin/drive/callback
GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY=base64-encoded-32-byte-key
FIREBASE_SERVICE_ACCOUNT_BASE64=base64-encoded-service-account-json
```

Contoh membuat kunci enkripsi dengan Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Jangan gunakan awalan `NEXT_PUBLIC_` untuk rahasia dan jangan commit `.env.local` atau service-account JSON. Jika consent screen masih berstatus Testing, tambahkan akun resmi sekolah sebagai test user.

Aturan Firestore terbaru telah di-deploy ke project `tkj-smkn-2-kolaka`.
Untuk deploy perubahan berikutnya:

```powershell
firebase deploy --only firestore:rules --project tkj-smkn-2-kolaka
```

Setelah environment siap, masuk sebagai Admin atau Kepala Program dan pilih
**Kunci akun Google resmi sekolah** satu kali. Pada setup pertama ini saja,
Google akan meminta memilih akun; pilih akun sekolah yang benar. Setelah email
terkunci ditampilkan di panel, pengelola lain tidak perlu memilih akun. Token
refresh disimpan terenkripsi di Firestore pada dokumen `privateConfig/googleDrive`,
dan aturan Firestore menolak akses langsung dari browser. Setup awal hanya dapat
dilakukan sekali; untuk mengganti akun, pengelola tepercaya harus menghapus
dokumen tersebut melalui Firebase Console lalu mengulang setup.

Unggahan menerima JPG, PNG, dan WebP dengan ukuran maksimal 5 MB per foto. Ukuran yang disarankan adalah 1920 x 1080 px (16:9) untuk foto fasilitas dan 1200 x 900 px (4:3) untuk foto anggota tim; ukuran ini hanya rekomendasi, bukan syarat unggah. Teks alternatif foto anggota tim dibuat otomatis dari namanya. Foto publik dapat dilihat siapa pun.

Jika deployment memakai Vercel, perhatikan batas ukuran request Function bawaan 4,5 MB. Untuk mempertahankan batas foto 5 MB, aktifkan batas request 20 MiB yang tersedia sebagai beta pada plan/runtime yang memenuhi syarat, atau gunakan hosting dengan batas request yang sesuai.

## Perintah pengembangan dan validasi

```powershell
npm install
npm run dev
npm run lint
npx tsc --noEmit
npm run build
```

Portal memerlukan konfigurasi Firebase client di `.env.local`. Operasi API
admin juga memerlukan `FIREBASE_SERVICE_ACCOUNT_BASE64` di environment server.
Jangan commit file environment, service-account JSON, OAuth credentials, atau
token.
