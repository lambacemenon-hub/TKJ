import type { SiteData } from "@/types";

export const siteData: SiteData = {
  brand: "TKJ SMKN 2 Kolaka",
  navigation: {
    items: [
      { label: "Beranda", href: "/" },
      { label: "Profil", href: "/profil" },
      { label: "Sistem", href: "/#systems" },
      { label: "Kontak", href: "/#contact" },
    ],
    cta: "Login",
    ctaHref: "/login",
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
        title: "Aset",
        description:
          "Pantau perangkat, lokasi, kondisi, dan riwayat peminjaman aset jurusan secara terstruktur.",
        icon: "Database",
        href: "/admin/inventory",
      },
      {
        title: "LMS",
        description:
          "Akses materi, tugas, kuis, dan progres pembelajaran dalam ruang belajar digital.",
        icon: "BookOpen",
        href: "#contact",
      },
      {
        title: "PKL",
        description:
          "Kelola pendaftaran, pembimbingan, logbook, penilaian, dan laporan praktik kerja industri.",
        icon: "BriefcaseBusiness",
        href: "#contact",
      },
      {
        title: "UKK",
        description:
          "Dukung proses asesmen, bukti kompetensi, jadwal, hasil, dan sertifikasi peserta didik.",
        icon: "Award",
        href: "#contact",
      },
    ],
  },
  certification: {
    eyebrow: "Sertifikasi LSP-P1 & UKK",
    title: "Sertifikat Kompetensi resmi untuk lulusan TKJ.",
    description:
      "Lulusan TKJ SMKN 2 Kolaka dibekali kompetensi teknis dan kesempatan memperoleh Sertifikat Kompetensi resmi melalui Uji Kompetensi Keahlian (UKK) serta LSP-P1 SMKN 2 Kolaka yang terlisensi BNSP.",
    points: [
      "Sertifikasi berbasis standar kompetensi nasional.",
      "Asesmen langsung oleh asesor kompetensi.",
      "Pengakuan kemampuan untuk melanjutkan studi atau bekerja.",
      "Dokumentasi kompetensi yang siap digunakan untuk dunia industri.",
    ],
    portalLabel: "Kunjungi Portal LSP-P1",
    portalHref: "https://lspp1smkn2kolaka.my.id",
  },
  careerProspects: {
    eyebrow: "Prospek Karier & Mitra Industri",
    title: "Tiga jalur utama setelah lulus.",
    description:
      "Lulusan TKJ dapat memilih jalur karier yang sesuai dengan minat, kemampuan, dan rencana pengembangan diri.",
    paths: [
      {
        title: "Bekerja",
        description:
          "Siap berkontribusi di bidang teknologi informasi dan jaringan.",
        items: [
          "Network Engineer",
          "Teknisi Fiber Optik",
          "System Administrator",
          "IT Support",
        ],
      },
      {
        title: "Melanjutkan Kuliah",
        description:
          "Melanjutkan pendidikan pada bidang teknologi dan informatika.",
        items: [
          "Teknik Informatika",
          "Sistem Informasi",
          "Teknik Komputer",
        ],
      },
      {
        title: "Wirausaha",
        description:
          "Membangun usaha mandiri berbasis kemampuan teknis TKJ.",
        items: [
          "Jasa Instalasi Jaringan/WiFi",
          "Servis Komputer",
        ],
      },
    ],
  },
  profilePage: {
    metadata: {
      title: "Profil Jurusan TKJ — SMKN 2 Kolaka",
      description:
        "Profil Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka, mencakup visi, misi, peta pembelajaran, fasilitas, dan pengelola jurusan.",
    },
    hero: {
      eyebrow: "Profil Program Keahlian",
      title: "Profil Jurusan Teknik Komputer dan Jaringan",
      subtitle:
        "Identitas, arah pengembangan, pembelajaran, fasilitas, dan pengelola Jurusan TKJ SMKN 2 Kolaka.",
      breadcrumbHomeLabel: "Beranda",
      breadcrumbHomeHref: "/",
      breadcrumbCurrentLabel: "Profil",
    },
    visionMission: {
      eyebrow: "Visi, Misi & Tujuan",
      title: "Arah pengembangan Jurusan TKJ",
      description:
        "Landasan utama untuk membangun pembelajaran yang relevan, berkarakter, dan siap menghadapi kebutuhan dunia kerja.",
      visionTitle: "Visi",
      visionText:
        "Menjadi jurusan unggulan yang menghasilkan lulusan kompeten, berkarakter, adaptif, dan siap bersaing di bidang teknologi informasi dan jaringan.",
      missionTitle: "Misi",
      missionItems: [
        "Menyelenggarakan pembelajaran berbasis praktik dan standar industri.",
        "Mengembangkan kompetensi jaringan, perangkat keras, server, dan keamanan.",
        "Membangun budaya kolaborasi, disiplin, dan pemecahan masalah.",
        "Memperkuat kerja sama dengan dunia industri dan lembaga sertifikasi.",
      ],
      goalsTitle: "Tujuan",
      goalsItems: [
        "Menyiapkan lulusan dengan kompetensi teknis yang terukur.",
        "Mendorong peserta didik memperoleh sertifikat kompetensi resmi.",
        "Membentuk lulusan siap bekerja, melanjutkan studi, atau berwirausaha.",
        "Mengembangkan fasilitas dan pembelajaran yang mengikuti perkembangan teknologi.",
      ],
    },
    learningMap: {
      eyebrow: "Peta Pembelajaran",
      title: "Perjalanan belajar kelas X sampai XII",
      description:
        "Pembelajaran disusun bertahap agar peserta didik membangun fondasi, menguasai kompetensi jaringan, dan siap menghadapi dunia industri.",
      levels: [
        {
          level: "Kelas X",
          title: "Dasar-dasar TJKT & Hardware",
          description:
            "Membangun fondasi teknologi, perangkat keras, dan keselamatan kerja.",
          items: [
            "Pengenalan TJKT",
            "Perakitan dan troubleshooting",
            "Sistem operasi dasar",
          ],
        },
        {
          level: "Kelas XI",
          title: "Jaringan Komputer, Routing/Switching & Server",
          description:
            "Memperdalam konfigurasi jaringan, layanan server, dan administrasi sistem.",
          items: [
            "LAN dan jaringan nirkabel",
            "Routing dan switching",
            "Server dan layanan jaringan",
          ],
        },
        {
          level: "Kelas XII",
          title: "PKL, Persiapan UKK & Sertifikasi LSP-P1",
          description:
            "Mengintegrasikan kompetensi melalui praktik industri dan asesmen sertifikasi.",
          items: [
            "Praktik Kerja Industri",
            "Persiapan Uji Kompetensi Keahlian",
            "Sertifikasi LSP-P1 SMKN 2 Kolaka",
          ],
        },
      ],
    },
    facilities: {
      eyebrow: "Fasilitas & Laboratorium Praktik",
      title: "Ruang praktik untuk pembelajaran yang nyata.",
      description:
        "Fasilitas jurusan mendukung praktik berulang, penguatan kompetensi, dan simulasi kerja sesuai kebutuhan industri.",
      labs: [
        {
          name: "Lab Jaringan & Routing",
          description:
            "Ruangan praktik konfigurasi jaringan kabel, nirkabel, routing, dan switching.",
          tools: ["Router", "Switch Managed", "Access Point", "Cable Tester"],
          icon: "Network",
          photos: [
            {
              src: "/gallery-1.jpg",
              alt: "Foto Lab Jaringan dan Routing TKJ",
            },
            {
              src: "/gallery-2.jpg",
              alt: "Perangkat jaringan di Lab TKJ",
            },
          ],
        },
        {
          name: "Lab Hardware & Troubleshooting",
          description:
            "Area perakitan, pemeliharaan, dan diagnosis perangkat komputer.",
          tools: ["PC Rakitan", "Multimeter", "Toolkit", "Perangkat Uji"],
          icon: "Cpu",
          photos: [
            {
              src: "/gallery-3.jpg",
              alt: "Foto Lab Hardware dan Troubleshooting TKJ",
            },
            {
              src: "/gallery-4.jpg",
              alt: "Perangkat komputer untuk praktik TKJ",
            },
          ],
        },
        {
          name: "Lab Server & Infrastruktur",
          description:
            "Praktik layanan server, administrasi sistem, dan infrastruktur jaringan.",
          tools: ["Server", "NAS", "UPS", "Rack Server"],
          icon: "Server",
          photos: [
            {
              src: "/gallery-5.jpg",
              alt: "Foto Lab Server dan Infrastruktur TKJ",
            },
            {
              src: "/gallery-6.jpg",
              alt: "Infrastruktur server untuk praktik TKJ",
            },
          ],
        },
        {
          name: "Lab Pembelajaran & Multimedia",
          description:
            "Ruang pembelajaran digital, presentasi, dan produksi konten teknologi.",
          tools: ["Proyektor", "Komputer", "Whiteboard", "Perangkat Audio"],
          icon: "BookOpen",
          photos: [
            {
              src: "/gallery-7.jpg",
              alt: "Foto Lab Pembelajaran dan Multimedia TKJ",
            },
            {
              src: "/gallery-8.jpg",
              alt: "Media pembelajaran digital Jurusan TKJ",
            },
          ],
        },
      ],
    },
    team: {
      eyebrow: "Struktur Pengelola & Guru Produktif",
      title: "Tim pengajar dan pengelola Jurusan TKJ.",
      description:
        "Pengelola dan guru produktif mendampingi peserta didik dari pembelajaran dasar hingga persiapan sertifikasi.",
      members: [
        {
          name: "Nama Kepala Program",
          role: "Kepala Program",
          skills: ["Manajemen jurusan", "Pengembangan kurikulum"],
          photoSrc: "/tkj-logo.png",
          photoAlt: "Foto placeholder Kepala Program TKJ",
        },
        {
          name: "Nama Kepala Laboratorium",
          role: "Kepala Lab",
          skills: ["Pengelolaan lab", "Keselamatan praktik"],
          photoSrc: "/tkj-logo.png",
          photoAlt: "Foto placeholder Kepala Laboratorium TKJ",
        },
        {
          name: "Nama Guru Produktif 1",
          role: "Guru Produktif",
          skills: ["Jaringan komputer", "Routing & switching"],
          photoSrc: "/tkj-logo.png",
          photoAlt: "Foto placeholder Guru Produktif Jaringan TKJ",
        },
        {
          name: "Nama Guru Produktif 2",
          role: "Guru Produktif",
          skills: ["Hardware", "Server & administrasi"],
          photoSrc: "/tkj-logo.png",
          photoAlt: "Foto placeholder Guru Produktif Hardware TKJ",
        },
      ],
    },
    cta: {
      eyebrow: "Jelajahi Jurusan",
      title: "Siap melangkah bersama Jurusan TKJ?",
      description:
        "Kenali sistem pembelajaran, proses sertifikasi, atau hubungi jurusan untuk informasi PPDB.",
      exploreLabel: "Jelajahi Jurusan",
      exploreHref: "/#systems",
      certificationLabel: "Sertifikasi LSP-P1",
      certificationHref: "https://lspp1smkn2kolaka.my.id",
      contactLabel: "Kontak / PPDB",
      contactHref: "/#contact",
    },
  },
  footer: {
    description:
      "Portal terpadu Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka untuk mendukung pembelajaran dan pengelolaan jurusan.",
    navigationHeading: "Navigasi",
    contactHeading: "Kontak & Lokasi",
    location: "SMKN 2 Kolaka, Sulawesi Tenggara",
    phoneHref: "tel:+6280000000000",
    whatsappHref: "https://wa.me/6280000000000",
    emailHref: "mailto:tkj@smkn2kolaka.sch.id",
    socialLinks: [
      {
        label: "Instagram",
        href: "https://www.instagram.com/",
        icon: "Instagram",
      },
      {
        label: "Facebook",
        href: "https://www.facebook.com/",
        icon: "Facebook",
      },
      {
        label: "Youtube",
        href: "https://www.youtube.com/",
        icon: "Youtube",
      },
    ],
    copyright: "© 2026 TKJ SMKN 2 Kolaka. Hak cipta dilindungi.",
    backToTopLabel: "Kembali ke atas",
  },
  metadata: {
    title: "TKJ SMKN 2 Kolaka — Portal Jurusan Terpadu",
    description:
      "Profil program keahlian dan ekosistem digital Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka.",
  },
};
