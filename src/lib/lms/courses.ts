export type LmsQuiz = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export type LmsLesson = {
  id: string;
  title: string;
  estimatedMinutes: number;
  sections: {
    heading: string;
    paragraphs: string[];
    points?: string[];
  }[];
  quiz: LmsQuiz;
};

export type LmsCourse = {
  id: string;
  code: string;
  title: string;
  phase: string;
  summary: string;
  competencies: string[];
  lessons: LmsLesson[];
};

export const lmsCourses: LmsCourse[] = [
  {
    id: "fase-e-dasar-tkj",
    code: "TKJ-FE-001",
    title: "Fondasi Digital, Perangkat, dan Keselamatan Jaringan",
    phase: "Kelas X - Fase E",
    summary:
      "Kenali perangkat jaringan, media transmisi, topologi, dan pengalamatan IPv4 melalui materi singkat dan kuis formatif.",
    competencies: [
      "Mengidentifikasi perangkat dan kebutuhan jaringan",
      "Membaca topologi serta memilih media transmisi",
      "Memahami pengalamatan IPv4 dan keselamatan kerja",
    ],
    lessons: [
      {
        id: "perangkat-keselamatan",
        title: "Perangkat jaringan dan keselamatan kerja",
        estimatedMinutes: 15,
        sections: [
          {
            heading: "Perangkat utama",
            paragraphs: [
              "Kartu jaringan (NIC) menghubungkan komputer ke jaringan. Switch meneruskan frame di dalam jaringan lokal, sedangkan router menghubungkan jaringan yang berbeda.",
              "Sebelum merancang jaringan, catat fungsi, jumlah, kondisi, dan kebutuhan daya setiap perangkat.",
            ],
            points: [
              "NIC: antarmuka jaringan pada komputer.",
              "Switch: menghubungkan perangkat dalam satu LAN.",
              "Router: meneruskan paket antarjaringan.",
            ],
          },
          {
            heading: "Keselamatan sebelum praktik",
            paragraphs: [
              "Periksa kabel dan sumber daya, jaga area kerja tetap kering dan rapi, serta matikan perangkat sebelum memindahkan sambungan fisik. Ikuti SOP dan arahan guru saat bekerja di laboratorium.",
            ],
          },
        ],
        quiz: {
          question:
            "Perangkat apa yang menghubungkan beberapa komputer dalam satu jaringan lokal?",
          options: ["Modem", "Switch", "Printer", "UPS"],
          answerIndex: 1,
          explanation:
            "Switch menghubungkan perangkat dalam LAN dan meneruskan frame ke port tujuan.",
        },
      },
      {
        id: "media-topologi",
        title: "Media transmisi dan topologi",
        estimatedMinutes: 18,
        sections: [
          {
            heading: "Media transmisi",
            paragraphs: [
              "Jaringan dapat memakai kabel tembaga, serat optik, atau gelombang radio. Pilih media berdasarkan jarak, kebutuhan kapasitas, kondisi lingkungan, biaya, dan kemampuan perawatan.",
            ],
            points: [
              "UTP umum dipakai untuk koneksi Ethernet jarak pendek.",
              "Serat optik sesuai untuk jarak dan kapasitas yang lebih tinggi.",
              "Wi-Fi menghubungkan perangkat tanpa kabel, tetapi tetap perlu perencanaan cakupan dan keamanan.",
            ],
          },
          {
            heading: "Membaca topologi",
            paragraphs: [
              "Topologi menggambarkan hubungan antarperangkat. Pada topologi bintang, perangkat akhir terhubung ke perangkat pusat seperti switch. Diagram yang jelas membantu pemasangan dan pemecahan masalah.",
            ],
          },
        ],
        quiz: {
          question:
            "Pada topologi bintang sederhana, ke perangkat mana komputer biasanya terhubung?",
          options: [
            "Ke satu komputer lain secara berantai",
            "Ke perangkat pusat seperti switch",
            "Ke printer saja",
            "Ke sumber listrik",
          ],
          answerIndex: 1,
          explanation:
            "Topologi bintang menghubungkan setiap perangkat akhir ke perangkat pusat.",
        },
      },
      {
        id: "ipv4-konektivitas",
        title: "Pengalamatan IPv4 dan uji konektivitas",
        estimatedMinutes: 20,
        sections: [
          {
            heading: "Alamat dan subnet",
            paragraphs: [
              "Alamat IPv4 mengidentifikasi antarmuka pada jaringan. Subnet mask atau prefix menunjukkan bagian jaringan dan bagian host. Perangkat yang berkomunikasi langsung pada satu LAN harus memiliki konfigurasi yang sesuai dengan rancangan subnet.",
            ],
            points: [
              "Catat alamat IP, prefix/subnet mask, dan gateway.",
              "Hindari alamat duplikat.",
              "Gunakan tabel pengalamatan agar konfigurasi dapat ditinjau.",
            ],
          },
          {
            heading: "Pengujian dasar",
            paragraphs: [
              "Setelah konfigurasi, periksa sambungan fisik dan parameter IP terlebih dahulu. Uji konektivitas hanya pada perangkat latihan yang diizinkan, lalu tulis hasil dan langkah diagnosis dengan jelas.",
            ],
          },
        ],
        quiz: {
          question:
            "Apa fungsi default gateway pada konfigurasi IPv4 sebuah komputer?",
          options: [
            "Menyimpan salinan berkas",
            "Menghubungkan komputer ke jaringan lain",
            "Mengganti alamat MAC",
            "Mengukur panjang kabel",
          ],
          answerIndex: 1,
          explanation:
            "Default gateway meneruskan lalu lintas dari jaringan lokal menuju jaringan lain.",
        },
      },
    ],
  },
];
