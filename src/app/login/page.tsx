import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "./LoginForm";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Login — TKJ SMKN 2 Kolaka",
  description:
    "Halaman login portal terpadu Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka.",
};

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <section className={styles.shell} aria-label="Login portal TKJ">
        <div className={styles.brandPanel}>
          <Link href="/" className={styles.logoLink}>
            <Image
              src="/tkj-logo.png"
              alt="Logo TKJ SMKN 2 Kolaka"
              width={58}
              height={58}
              className={styles.logo}
              priority
            />
            <span className={styles.brandName}>TKJ SMKN 2 Kolaka</span>
          </Link>

          <div className={styles.brandCopy}>
            <p className={styles.eyebrow}>Portal Terpadu</p>
            <h1 className={styles.brandTitle}>
              Selamat datang di ekosistem digital TKJ.
            </h1>
            <p className={styles.brandDescription}>
              Masuk untuk mengakses layanan pembelajaran, aset, PKL, dan uji
              kompetensi.
            </p>
          </div>
        </div>

        <div className={styles.formPanel}>
          <h2 className={styles.formHeading}>Masuk ke Portal</h2>
          <p className={styles.formDescription}>
            Pilih peran Anda dan gunakan akun yang telah terdaftar.
          </p>
          <LoginForm />
          <Link href="/" className={styles.backLink}>
            <ArrowLeft aria-hidden="true" size={17} />
            Kembali ke beranda
          </Link>
        </div>
      </section>
    </main>
  );
}
