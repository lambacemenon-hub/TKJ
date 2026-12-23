This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

Deploy aturan Firestore yang melindungi token server:

```powershell
firebase deploy --only firestore:rules
```

Setelah environment siap, masuk sebagai Admin dan pilih **Kunci akun Google resmi sekolah** satu kali. Pada setup pertama ini saja, Google akan meminta memilih akun; pilih akun sekolah yang benar. Setelah email terkunci ditampilkan di panel, admin lain tidak perlu memilih akun. Token refresh disimpan terenkripsi di Firestore pada dokumen `privateConfig/googleDrive`, dan aturan Firestore menolak akses langsung dari browser. Setup awal hanya dapat dilakukan sekali; untuk mengganti akun, pengelola tepercaya harus menghapus dokumen tersebut melalui Firebase Console lalu mengulang setup.

Unggahan menerima JPG, PNG, dan WebP dengan ukuran maksimal 5 MB per foto. Ukuran yang disarankan adalah 1920 x 1080 px (16:9) untuk foto fasilitas dan 1200 x 900 px (4:3) untuk foto anggota tim; ukuran ini hanya rekomendasi, bukan syarat unggah. Teks alternatif foto anggota tim dibuat otomatis dari namanya. Foto publik dapat dilihat siapa pun.

Jika deployment memakai Vercel, perhatikan batas ukuran request Function bawaan 4,5 MB. Untuk mempertahankan batas foto 5 MB, aktifkan batas request 20 MiB yang tersedia sebagai beta pada plan/runtime yang memenuhi syarat, atau gunakan hosting dengan batas request yang sesuai.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
