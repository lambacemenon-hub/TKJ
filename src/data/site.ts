import type { SiteData } from "@/types";

export const siteData: SiteData = {
  brand: "TKJ SMKN 2 Kolaka",
  navigation: {
    items: [
      { label: "Beranda", href: "#home" },
      { label: "Profil", href: "#profile" },
      { label: "Sistem", href: "#systems" },
      { label: "Kontak", href: "#contact" },
    ],
    cta: "Jelajahi Sistem",
    ctaHref: "#systems",
    ariaLabel: "Navigasi utama",
  },
  hero: {
    eyebrow: "Jurusan Teknik Komputer dan Jaringan",
    title: [
      "Belajar. Berkarya.",
      "Terhubung.",
      "Siap Menjadi Profesional IT.",
    ],
    description:
      "Portal terpadu Jurusan TKJ SMKN 2 Kolaka untuk mengembangkan kompetensi jaringan, perangkat keras, pembelajaran digital, praktik industri, dan pengujian keahlian.",
    primaryCta: "Lihat Sistem Terpadu",
    primaryHref: "#systems",
    secondaryCta: "Kenali Jurusan",
    secondaryHref: "#profile",
  },
  profile: {
    eyebrow: "Profil Program Keahlian",
    title: "Membentuk talenta teknologi yang kompeten dan adaptif.",
    description:
      "Teknik Komputer dan Jaringan mempersiapkan peserta didik untuk merancang, memasang, mengelola, dan memelihara infrastruktur teknologi informasi secara profesional.",
    focusTitle: "Fokus pembelajaran",
    focusDescription:
      "Pendidikan berbasis praktik dengan pengalaman nyata untuk membangun kemampuan teknis, kolaborasi, dan pemecahan masalah.",
    features: [
      "Administrasi jaringan komputer",
      "Perangkat keras dan troubleshooting",
      "Server dan layanan jaringan",
      "Keamanan serta dokumentasi sistem",
    ],
  },
  stats: [
    { value: "5", label: "Modul Terpadu" },
    { value: "1", label: "Portal Jurusan" },
    { value: "Digital", label: "Pembelajaran & Administrasi" },
    { value: "TKJ", label: "SMKN 2 Kolaka" },
  ],
  services: {
    eyebrow: "Ekosistem Digital TKJ",
    title: "Satu sistem untuk seluruh perjalanan belajar.",
    description:
      "Setiap modul saling terhubung untuk mendukung pembelajaran, pengelolaan aset, praktik industri, dan penilaian kompetensi.",
    items: [
      {
        title: "Inventaris Aset",
        description:
          "Pantau perangkat, lokasi, kondisi, dan riwayat peminjaman aset jurusan secara terstruktur.",
        icon: "Database",
        href: "#contact",
      },
      {
        title: "LMS",
        description:
          "Akses materi, tugas, kuis, dan progres pembelajaran dalam ruang belajar digital.",
        icon: "BookOpen",
        href: "#contact",
      },
      {
        title: "Sistem PKL",
        description:
          "Kelola pendaftaran, pembimbingan, logbook, penilaian, dan laporan praktik kerja industri.",
        icon: "BriefcaseBusiness",
        href: "#contact",
      },
      {
        title: "Uji Kompetensi",
        description:
          "Dukung proses asesmen, bukti kompetensi, jadwal, hasil, dan sertifikasi peserta didik.",
        icon: "Award",
        href: "#contact",
      },
    ],
  },
  footer: {
    description:
      "Portal terpadu Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka untuk mendukung pembelajaran dan pengelolaan jurusan.",
    navigationHeading: "Navigasi",
    contactHeading: "Lokasi",
    location: "SMKN 2 Kolaka, Sulawesi Tenggara",
    copyright: "© 2026 TKJ SMKN 2 Kolaka. Hak cipta dilindungi.",
    backToTopLabel: "Kembali ke atas",
  },
  metadata: {
    title: "TKJ SMKN 2 Kolaka — Portal Jurusan Terpadu",
    description:
      "Profil program keahlian dan ekosistem digital Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka.",
  },
};
