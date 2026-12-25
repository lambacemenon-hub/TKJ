# Rencana SSO akun belajar.id

Status saat ini: portal dan LMS kustom memakai Firebase Authentication dengan
akun yang sudah dikelola aplikasi. Login Google/SSO belajar.id belum aktif;
dokumen ini adalah panduan untuk tahap integrasi berikutnya.

## Integrasi yang disarankan

1. Aktifkan provider Google pada Firebase Authentication dan atur domain resmi
   sekolah melalui konfigurasi Firebase/Google Workspace.
2. Ikuti redirect URI yang ditampilkan Firebase Console untuk project tersebut.
   Jangan menebak callback atau menyalin URL contoh dari lingkungan lain.
3. Minta scope minimum `openid email profile`. Jangan meminta akses Drive,
   Gmail, atau refresh token untuk kebutuhan login.
4. Gunakan Firebase Authentication SDK yang sudah menjadi pola aplikasi.
   Jangan menaruh client secret di browser, `NEXT_PUBLIC_*`, source code, atau
   log.
5. Setelah login, cocokkan email terverifikasi dengan profil
   `users/{uid}`. Role `Siswa`, `Guru`, atau `Admin` harus diberikan melalui
   proses sekolah yang terotorisasi; jangan menetapkan role berdasarkan input
   browser atau email saja.

## Pemetaan domain sebagai kandidat

Jika sekolah menyetujui pemetaan otomatis, gunakan pencocokan domain eksak
setelah identitas Google diverifikasi:

| Domain email | Kandidat awal |
| --- | --- |
| `@smk.belajar.id` | Siswa |
| `@guru.smk.belajar.id` | Guru |
| domain lain | Tolak atau arahkan ke bantuan resmi |

Domain hanya memberi kandidat role. Verifikasi roster dan kelas dengan data
sekolah, jangan pernah memberi role `Admin` melalui pemetaan domain, dan jangan
menggunakan akun bersama.

## Keamanan dan pengujian

- Tinjau Firestore Rules agar siswa hanya dapat membaca profil dan progresnya
  sendiri; role dan isi kursus tidak boleh dapat diubah dari browser oleh siswa.
- Gunakan HTTPS pada production dan cookie/session handling sesuai Firebase SDK.
- Uji akun tanpa email terverifikasi, domain mirip
  `smk.belajar.id.attacker.example`, akun ditangguhkan, logout, dan perubahan
  email.
- Jangan menaruh token, authorization code, secret, atau data sensitif di URL
  maupun log.
- Minta pemilik domain sekolah menyetujui nama aplikasi, domain, alur akun,
  penghapusan akun, dan proses dukungan sebelum mengaktifkan SSO.

Referensi: [Firebase Authentication](https://firebase.google.com/docs/auth)
dan [Sign in with Google](https://firebase.google.com/docs/auth/web/google-signin).
