# Checklist pelindungan data untuk LMS TKJ

Checklist implementasi teknis ini bukan pendapat hukum atau bukti kepatuhan
otomatis. Pemilik/pengendali data sekolah perlu menetapkan dasar pemrosesan,
retensi, kewenangan, dan keputusan akhir bersama petugas hukum/pelindungan data.

Rujukan utama: [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022).
Pasal 46 mengatur pemberitahuan tertulis kegagalan pelindungan data pribadi
paling lambat 3 x 24 jam kepada subjek data dan lembaga yang berwenang sesuai
ketentuan undang-undang. Tim sekolah harus mengesahkan alur dan penerima
pemberitahuan sebelum sistem digunakan.

## 1. Tata kelola dan minimisasi data

- [ ] Tetapkan sekolah sebagai pengendali data, vendor/penyedia sebagai prosesor
      sesuai peran dan kontrak; dokumentasikan tujuan, kategori data, alur,
      lokasi pemrosesan, dan dasar pemrosesan tiap fitur.
- [ ] Inventarisasi data: identitas akun, kelas, progres/hasil belajar, logbook,
      catatan lab, dan log keamanan. Jangan mengumpulkan tanggal lahir atau data
      tambahan kecuali tujuan dan dasar pemrosesannya jelas.
- [ ] Tetapkan jadwal retensi dan penghapusan untuk akun lulus/pindah, antrean
      offline, log, backup, dan data analitik.
- [ ] Hindari publikasi papan skor atau profil yang mengungkap nama, email,
      nomor induk, kelas rinci, nilai, atau aktivitas individu. Gunakan laporan
      agregat dan akses terbatas.
- [ ] Pisahkan data identitas dari hasil belajar bila memungkinkan; gunakan ID
      internal acak pada layanan grader/analitik.
- [ ] Dokumentasikan alur transfer data lintas negara. Utamakan region Indonesia
      untuk layanan cloud bila tersedia dan sesuai kebijakan sekolah.

## 2. RBAC dan autentikasi

- [ ] Terapkan role `Student`, `Teacher`, `LMS Admin`, dan `Privacy/Security
      Admin` dengan least privilege serta pembatasan berdasarkan kelas/kursus.
- [ ] Siswa hanya mengakses data sendiri dan materi/kelas yang diikuti.
- [ ] Guru hanya mengakses kelas yang ditugaskan; ekspor massal memerlukan
      otorisasi dan audit.
- [ ] Admin platform tidak otomatis memperoleh akses terhadap isi tugas/logbook
      bila tidak diperlukan.
- [ ] Setiap orang memakai identitas individual; larang akun bersama,
      pembagian password, dan kredensial SSH bersama.
- [ ] Wajibkan MFA untuk admin, verifikasi token OIDC di backend, rotasi sesi,
      logout yang membatalkan sesi, dan pencabutan akses saat pengguna keluar.
- [ ] Jangan memberikan role istimewa hanya karena domain email; verifikasi
      roster sekolah dan catat persetujuan perubahan role.

## 3. Anak dan persetujuan orang tua/wali

- [ ] Identifikasi kebutuhan dasar pemrosesan data anak dan prosedur persetujuan
      orang tua/wali sebelum pemrosesan yang memerlukannya, sesuai Pasal 25 UU
      PDP dan ketentuan yang berlaku.
- [ ] Simpan catatan persetujuan minimum: versi pemberitahuan, waktu, pihak
      pemberi persetujuan, anak terkait, tujuan, serta status pencabutan. Jangan
      menyimpan salinan identitas orang tua jika tidak dibutuhkan.
- [ ] Sediakan status terstruktur seperti `parentalConsentStatus` dan
      `consentUpdatedAt`; jangan menggunakan nilai `true` default atau
      menganggap login sekolah sebagai persetujuan.
- [ ] Blokir fitur pemrosesan non-esensial bila persetujuan yang diwajibkan
      belum ada atau sudah dicabut; sediakan alur bantuan manual.
- [ ] Jelaskan kepada siswa/orang tua data apa yang dikumpulkan, alasan, masa
      simpan, siapa penerimanya, dan cara menghubungi sekolah.

## 4. Hak subjek data

- [ ] Sediakan kanal permintaan resmi yang dapat dilacak dan verifikasi identitas
      secara proporsional tanpa meminta dokumen berlebihan.
- [ ] Buat alur dan batas waktu untuk permintaan informasi/pemberian akses,
      perbaikan/pembaruan, penghentian/pembatasan pemrosesan, penghapusan,
      penarikan persetujuan, keberatan, dan portabilitas sesuai ketentuan UU PDP.
- [ ] Catat tanggal masuk, verifikasi, keputusan, tindakan, alasan pengecualian,
      dan tanggal penyelesaian.
- [ ] Terapkan penghapusan/anonimisasi ke database, indeks pencarian, cache,
      ekspor, layanan pihak ketiga, dan backup sesuai kebijakan retensi.
- [ ] Sediakan prosedur koreksi data yang tidak merusak rekam akademik yang
      memang harus dipertahankan menurut aturan pendidikan.

## 5. Keamanan teknis dan Auto-Grader

- [ ] TLS untuk seluruh koneksi eksternal; enkripsi disk/backup dan secret di
      penyimpanan terkelola. Rotasi credential dan kunci secara terjadwal.
- [ ] Batasi akses database/Redis pada jaringan privat; jangan buka port
      manajemen, SSH perangkat, atau API administrasi ke internet.
- [ ] Auto-grader menerima IP hanya dari CIDR lab privat allowlist, rubrik ID
      terdaftar, token API, dan kredensial server-side. Tolak target publik,
      loopback, link-local, metadata cloud, dan target di luar sesi lab.
- [ ] Jalankan perintah grader baca-saja yang telah ditetapkan; jangan menerima
      command string atau password perangkat dari siswa.
- [ ] Pisahkan VLAN lab, batasi egress, kuota CPU/RAM, masa aktif lab, dan akses
      ke antarmuka manajemen sekolah.
- [ ] Verifikasi host key SSH; akun grader tidak memiliki shell admin atau
      akses sudo umum. Batasi sudo ke operasi pemeriksaan baca-saja bila perlu.
- [ ] Audit akses grader tanpa merekam password, private key, token, konfigurasi
      penuh, atau payload siswa yang tidak diperlukan.

## 6. PWA dan penyimpanan offline

- [ ] Simpan hanya kuis/logbook minimum yang dibutuhkan untuk sinkronisasi; tidak
      menyimpan password, token, nomor identitas tambahan, atau sesi OAuth di
      IndexedDB/cache.
- [ ] Beri tahu pengguna bahwa data antrean berada di perangkat dan dapat
      dihapus oleh pengguna/pengelola; anjurkan penguncian perangkat bersama.
- [ ] Terapkan UUID sebagai idempotency key, pengurutan FIFO, backoff terbatas,
      dan penanganan duplikasi di server.
- [ ] Cache hanya app shell dan katalog/materi yang dinyatakan publik/offline.
      Jangan cache respons API privat atau data nilai lintas akun.
- [ ] Sediakan tombol sinkronisasi manual, status antrean yang dapat dibaca
      screen reader, dan alur pemulihan antrean gagal.

## 7. Audit log dan respons kebocoran

- [ ] Audit login/logout, perubahan role/consent, ekspor, perubahan data,
      akses administrator, operasi grader, dan penghapusan data.
- [ ] Catat aktor, waktu UTC, objek, tindakan, hasil, dan correlation ID; jangan
      memasukkan password, token, isi formulir, atau rahasia konfigurasi.
- [ ] Simpan log dengan akses terbatas, retensi yang disetujui, sinkronisasi
      waktu, dan perlindungan dari perubahan/penghapusan tanpa izin.
- [ ] Tetapkan kontak insiden, penanggung jawab keputusan, teknis forensik,
      kanal komunikasi, dan prosedur mempertahankan bukti.
- [ ] Dalam insiden, isolasi akses terdampak, rotasi credential/kunci, nilai
      cakupan serta risiko, dokumentasikan keputusan, dan siapkan pemberitahuan
      tertulis sesuai tenggat hukum yang berlaku.
- [ ] Prosedur operasional harus memungkinkan notifikasi 3 x 24 jam sesuai
      Pasal 46 UU PDP; verifikasi penerima, isi minimal, dan cara pemberitahuan
      dengan penasihat hukum.
- [ ] Lakukan latihan tabletop insiden sekurangnya berkala dan catat tindakan
      perbaikan.

## 8. WCAG 2.2 Level AA dan aksesibilitas

- [ ] **2.4.11 Focus Not Obscured:** sticky header tidak menutupi fokus; gunakan
      scroll padding/margin dan uji navigasi keyboard.
- [ ] **2.5.7 Dragging Movements:** seluruh aktivitas drag memiliki alternatif
      satu klik/form untuk memilih port/topologi.
- [ ] **2.5.8 Target Size:** target kontrol minimal 24 x 24 CSS px atau memenuhi
      pengecualian WCAG; untuk penggunaan sentuh utamakan minimal 44 x 44 px.
- [ ] **3.2.6 Consistent Help:** tautan bantuan berada di lokasi konsisten.
- [ ] **3.3.7 Redundant Entry:** gunakan data yang sudah terverifikasi dalam alur
      yang sama; minta konfirmasi, bukan input ulang tanpa alasan.
- [ ] **3.3.8 Accessible Authentication:** tidak menggunakan teka-teki kognitif
      atau CAPTCHA yang tidak aksesibel; izinkan paste dan password manager.
- [ ] Uji kontras teks minimal 4.5:1 untuk teks normal, zoom 200%, reflow mobile,
      screen reader, keyboard-only, reduced motion, dan pesan error.
- [ ] Audit otomatis membantu, tetapi lakukan pengujian manual dengan pengguna
      dan teknologi bantu sebelum menyatakan kesesuaian AA.

## 9. Catatan verifikasi PP 33/2026

Brief proyek menyebut `PP 33/2026`, tetapi nomor dan judul lengkap belum
disertakan dan penelusuran katalog resmi BPK pada saat scaffolding tidak
mengonfirmasi PP nasional yang dimaksud. Jangan mengutipnya sebagai kewajiban,
menentukan sanksi, atau mengklaim patuh berdasarkan rujukan itu sampai sekolah
memverifikasi teks, judul, status berlaku, dan relevansinya dengan penasihat
hukum. Checklist ini mengaitkan notifikasi 3 x 24 jam dengan Pasal 46 UU No. 27
Tahun 2022, bukan dengan PP yang belum terverifikasi.
