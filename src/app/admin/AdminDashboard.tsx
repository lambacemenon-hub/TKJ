"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  Award,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  ChevronRight,
  Database,
  FilePenLine,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { getAccountRole } from "@/lib/userRoles";
import styles from "./AdminDashboard.module.css";

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/admin", active: true },
  { label: "Pengguna", icon: Users, href: "/admin/users", adminOnly: true },
  { label: "Input Profil", icon: FilePenLine, href: "/admin/profile" },
  {
    label: "Inventaris Aset",
    icon: Database,
    href: "/admin/inventory",
  },
  { label: "LMS", icon: BookOpen },
  { label: "PKL", icon: BriefcaseBusiness },
  { label: "UKK", icon: Award },
];

const stats = [
  { label: "Total Pengguna", value: "248", note: "+12 bulan ini" },
  { label: "Aset Terdaftar", value: "186", note: "94% tersedia" },
  { label: "Siswa PKL", value: "72", note: "18 perusahaan" },
  { label: "UKK Selesai", value: "64", note: "82% kompeten" },
];

const activities = [
  {
    title: "Data aset baru ditambahkan",
    detail: "5 unit Switch Managed berhasil didaftarkan.",
    time: "12 menit lalu",
  },
  {
    title: "Laporan PKL diterima",
    detail: "Siswa kelas XII TKJ 2 mengirim laporan mingguan.",
    time: "48 menit lalu",
  },
  {
    title: "Nilai UKK diperbarui",
    detail: "Hasil asesmen Administrasi Infrastruktur Jaringan.",
    time: "2 jam lalu",
  },
];

const modules = [
  {
    title: "Input Profil",
    description: "Kelola visi, misi, pembelajaran, fasilitas, dan tim.",
    icon: FilePenLine,
    href: "/admin/profile",
  },
  {
    title: "Inventaris Aset",
    description: "Kelola perangkat, lokasi, kondisi, dan peminjaman.",
    icon: Database,
    href: "/admin/inventory",
  },
  {
    title: "Learning Management",
    description: "Materi, tugas, kuis, dan progres pembelajaran.",
    icon: BookOpen,
  },
  {
    title: "Praktik Kerja Industri",
    description: "Pendaftaran, logbook, pembimbingan, dan penilaian.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Uji Kompetensi",
    description: "Asesmen, bukti kompetensi, jadwal, dan hasil.",
    icon: Award,
  },
];

export function AdminDashboard() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      window.alert("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const role = await getAccountRole(user);
        if (role === "Admin") {
          setIsAuthorized(true);
        } else {
          router.replace("/login");
        }
      } else {
        router.replace("/login");
      }
    });

    return unsubscribe;
  }, [router]);

  if (!isAuthorized) {
    return (
      <div className={styles.loading}>
        <span className={styles.loadingSpinner} />
        Memeriksa sesi admin...
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <aside
        className={`${styles.sidebar} ${isMenuOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.sidebarHeader}>
          <Link href="/" className={styles.brand}>
            <Image
              src="/tkj-logo.png"
              alt="Logo TKJ SMKN 2 Kolaka"
              width={46}
              height={46}
              className={styles.logo}
              priority
            />
            <span>
              <strong>TKJ SMKN 2</strong>
              <small>Portal Admin</small>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Tutup menu"
            className={styles.closeMenu}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <nav className={styles.navigation} aria-label="Navigasi admin">
          <p className={styles.navigationLabel}>Menu Utama</p>
          {menuItems.map(({ label, icon: Icon, active, href, adminOnly }) =>
            adminOnly && !isAuthorized ? null : href ? (
              <Link
                key={label}
                href={href}
                className={`${styles.navigationItem} ${active ? styles.active : ""}`}
              >
                <Icon aria-hidden="true" size={19} />
                <span>{label}</span>
                {active ? <span className={styles.activeDot} /> : null}
              </Link>
            ) : (
              <button
                key={label}
                type="button"
                className={`${styles.navigationItem} ${active ? styles.active : ""}`}
              >
                <Icon aria-hidden="true" size={19} />
                <span>{label}</span>
                {active ? <span className={styles.activeDot} /> : null}
              </button>
            ),
          )}
        </nav>

        <div className={styles.sidebarFooter}>
          <button type="button" className={styles.navigationItem}>
            <Settings aria-hidden="true" size={19} />
            <span>Pengaturan</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={styles.navigationItem}
          >
            <LogOut aria-hidden="true" size={19} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {isMenuOpen ? (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setIsMenuOpen(false)}
          className={styles.overlay}
        />
      ) : null}

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Buka menu"
              className={styles.menuButton}
            >
              <Menu aria-hidden="true" size={21} />
            </button>
            <div>
              <p className={styles.greeting}>Selamat datang kembali</p>
              <h1 className={styles.pageTitle}>Dashboard Admin</h1>
            </div>
          </div>

          <div className={styles.topbarActions}>
            <label className={styles.search}>
              <Search aria-hidden="true" size={18} />
              <input type="search" placeholder="Cari data..." aria-label="Cari data" />
            </label>
            <button type="button" aria-label="Notifikasi" className={styles.iconButton}>
              <Bell aria-hidden="true" size={20} />
              <span className={styles.notificationDot} />
            </button>
            <div className={styles.profile}>
              <span className={styles.avatar}>AD</span>
              <span className={styles.profileText}>
                <strong>Administrator</strong>
                <small>Admin Portal</small>
              </span>
            </div>
          </div>
        </header>

        <div className={styles.content}>
          <section className={styles.heroCard}>
            <div>
              <p className={styles.heroEyebrow}>Panel Administrasi</p>
              <h2>Kelola seluruh ekosistem Jurusan TKJ</h2>
              <p>
                Pantau pengguna, aset, pembelajaran, PKL, dan uji kompetensi
                dalam satu dashboard terpadu.
              </p>
            </div>
            <div className={styles.heroBadge}>
              <ShieldCheck aria-hidden="true" size={28} />
              <span>
                <strong>Portal Aman</strong>
                <small>Admin terverifikasi</small>
              </span>
            </div>
          </section>

          <section aria-labelledby="overview-title">
            <div className={styles.sectionHeading}>
              <div>
                <p className={styles.sectionEyebrow}>Ringkasan</p>
                <h2 id="overview-title">Overview Sistem</h2>
              </div>
              <button type="button" className={styles.periodButton}>
                Bulan ini
                <ChevronRight aria-hidden="true" size={16} />
              </button>
            </div>

            <div className={styles.statsGrid}>
              {stats.map((stat, index) => (
                <article key={stat.label} className={styles.statCard}>
                  <span className={`${styles.statIcon} ${styles[`statIcon${index}`]}`}>
                    {index === 0 ? <Users aria-hidden="true" size={21} /> : null}
                    {index === 1 ? <Database aria-hidden="true" size={21} /> : null}
                    {index === 2 ? <BriefcaseBusiness aria-hidden="true" size={21} /> : null}
                    {index === 3 ? <Award aria-hidden="true" size={21} /> : null}
                  </span>
                  <p>{stat.label}</p>
                  <strong>{stat.value}</strong>
                  <small>{stat.note}</small>
                </article>
              ))}
            </div>
          </section>

          <div className={styles.dashboardGrid}>
            <section className={styles.panel} aria-labelledby="modules-title">
              <div className={styles.panelHeading}>
                <div>
                  <p className={styles.sectionEyebrow}>Modul</p>
                  <h2 id="modules-title">Akses Cepat</h2>
                </div>
              </div>
              <div className={styles.modulesGrid}>
                {modules.map(({ title, description, icon: Icon, href }) =>
                  href ? (
                    <Link
                      key={title}
                      href={href}
                      className={styles.moduleCard}
                    >
                      <span className={styles.moduleIcon}>
                        <Icon aria-hidden="true" size={22} />
                      </span>
                      <span>
                        <strong>{title}</strong>
                        <small>{description}</small>
                      </span>
                      <ChevronRight aria-hidden="true" size={18} />
                    </Link>
                  ) : (
                    <button
                      key={title}
                      type="button"
                      className={styles.moduleCard}
                    >
                    <span className={styles.moduleIcon}>
                      <Icon aria-hidden="true" size={22} />
                    </span>
                    <span>
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </span>
                    <ChevronRight aria-hidden="true" size={18} />
                    </button>
                  ),
                )}
              </div>
            </section>

            <section className={styles.panel} aria-labelledby="activity-title">
              <div className={styles.panelHeading}>
                <div>
                  <p className={styles.sectionEyebrow}>Terbaru</p>
                  <h2 id="activity-title">Aktivitas Sistem</h2>
                </div>
                <button type="button" className={styles.textButton}>
                  Lihat semua
                </button>
              </div>
              <div className={styles.activityList}>
                {activities.map((activity) => (
                  <article key={activity.title} className={styles.activityItem}>
                    <span className={styles.activityDot} />
                    <div>
                      <strong>{activity.title}</strong>
                      <p>{activity.detail}</p>
                      <small>{activity.time}</small>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
