"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Database,
  FilePenLine,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import {
  canAccessAdminWorkspace,
  getAccountRole,
} from "@/lib/userRoles";
import styles from "./AdminDashboard.module.css";

const adminNavigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Pengguna", href: "/admin/users", icon: Users },
  { label: "Input Profil", href: "/admin/profile", icon: FilePenLine },
  { label: "Inventaris Aset", href: "/admin/inventory", icon: Database },
  { label: "LMS", href: "/admin/lms", icon: BookOpen },
  { label: "PKL", href: "/admin/pkl", icon: BriefcaseBusiness },
  { label: "UKK", href: "/admin/ukk", icon: Award },
] as const;

type AdminModulePlaceholderProps = {
  module: "LMS" | "UKK";
};

export function AdminModulePlaceholder({
  module,
}: AdminModulePlaceholderProps) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [authorizationError, setAuthorizationError] = useState("");

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const role = await getAccountRole(user);
        if (!active) return;
        if (!canAccessAdminWorkspace(role)) {
          router.replace("/login");
          return;
        }
        setIsAuthorized(true);
      } catch {
        if (active) {
          setAuthorizationError(
            "Sesi admin tidak dapat diverifikasi. Silakan masuk kembali.",
          );
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      window.alert("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  if (!isAuthorized) {
    return authorizationError ? (
      <div className={styles.loading} role="alert">
        {authorizationError}
      </div>
    ) : (
      <div className={styles.loading} role="status">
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
          {adminNavigation.map(({ label, href, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              aria-current={label === module ? "page" : undefined}
              onClick={() => setIsMenuOpen(false)}
              className={`${styles.navigationItem} ${
                label === module ? styles.active : ""
              }`}
            >
              <Icon aria-hidden="true" size={19} />
              <span>{label}</span>
              {label === module ? (
                <span className={styles.activeDot} />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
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
              <p className={styles.greeting}>Panel administrasi</p>
              <h1 className={styles.pageTitle}>{module}</h1>
            </div>
          </div>
          <Link href="/admin" className={styles.textButton}>
            Kembali ke Dashboard
          </Link>
        </header>

        <div className={styles.content}>
          <section className={styles.heroCard}>
            <div>
              <p className={styles.heroEyebrow}>MODUL {module}</p>
              <h2>Halaman admin {module} belum tersedia</h2>
              <p>
                Tujuan navigasi {module} sudah aktif. Fitur pengelolaan modul
                ini belum tersedia untuk akun admin.
              </p>
            </div>
            {module === "LMS" ? (
              <BookOpen aria-hidden="true" size={38} />
            ) : (
              <Award aria-hidden="true" size={38} />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
