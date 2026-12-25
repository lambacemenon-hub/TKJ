"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  signOut,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  UserRound,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { getAccountRole } from "@/lib/userRoles";
import styles from "./LoginForm.module.css";

const roles = [
  "Siswa",
  "Guru",
  "Admin",
  "Kepala Program",
  "Kepala Sekolah",
  "Kepala Bengkel",
] as const;

export function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<(typeof roles)[number]>("Siswa");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("");
    setIsLoading(true);

    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("identifier") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const remember = form.get("remember") === "on";

    try {
      await setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence,
      );
      const credential = await signInWithEmailAndPassword(
        auth,
        identifier,
        password,
      );
      const accountRole = await getAccountRole(credential.user);

      if (accountRole !== role) {
        const mismatchMessage = accountRole
          ? `Akun ini terdaftar sebagai ${accountRole}, bukan ${role}. Silakan pilih peran yang sesuai.`
          : "Peran akun belum dikenali. Hubungi admin untuk memastikan peran akun.";
        try {
          await signOut(auth);
        } catch {
          setStatus(
            `${mismatchMessage} Sesi gagal diakhiri. Muat ulang halaman sebelum mencoba lagi.`,
          );
          return;
        }
        setStatus(mismatchMessage);
        return;
      }

      if (accountRole === "Admin") {
        router.replace("/admin");
        return;
      }

      if (accountRole === "Siswa") {
        router.replace("/siswa");
        return;
      }

      if (
        accountRole === "Guru" ||
        accountRole === "Kepala Program" ||
        accountRole === "Kepala Sekolah" ||
        accountRole === "Kepala Bengkel"
      ) {
        router.replace("/admin/inventory");
        return;
      }

      setStatus("Role akun belum dikenali. Hubungi admin untuk mendapatkan otoritas.");
    } catch (error) {
      const code =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : "";

      if (
        code === "auth/user-not-found" ||
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential"
      ) {
        setStatus("Email atau password salah.");
      } else if (code === "auth/invalid-email") {
        setStatus("Format email tidak valid.");
      } else if (code === "auth/too-many-requests") {
        setStatus("Terlalu banyak percobaan. Coba lagi nanti.");
      } else {
        setStatus("Login gagal. Periksa koneksi dan coba kembali.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className={styles.form} method="post" onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor="role" className={styles.label}>
          Masuk sebagai
        </label>
        <div className={styles.inputWrapper}>
          <UserRound aria-hidden="true" size={19} className={styles.inputIcon} />
          <select
            id="role"
            name="role"
            value={role}
            onChange={(event) =>
              setRole(event.target.value as (typeof roles)[number])
            }
            className={styles.input}
          >
            {roles.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="identifier" className={styles.label}>
          Username atau email
        </label>
        <div className={styles.inputWrapper}>
          <UserRound aria-hidden="true" size={19} className={styles.inputIcon} />
          <input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="Masukkan username atau email"
            required
            className={styles.input}
          />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="password" className={styles.label}>
          Password
        </label>
        <div className={styles.inputWrapper}>
          <LockKeyhole
            aria-hidden="true"
            size={19}
            className={styles.inputIcon}
          />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan password"
            required
            className={`${styles.input} ${styles.passwordInput}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className={styles.passwordToggle}
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" size={19} />
            ) : (
              <Eye aria-hidden="true" size={19} />
            )}
          </button>
        </div>
      </div>

      <div className={styles.formFooter}>
        <label className={styles.remember}>
          <input type="checkbox" name="remember" />
          Ingat saya
        </label>
        <a href="#forgot-password" className={styles.forgot}>
          Lupa password?
        </a>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={styles.submitButton}
      >
        <LogIn aria-hidden="true" size={19} />
        {isLoading ? "Memproses..." : `Masuk sebagai ${role}`}
      </button>

      <p aria-live="polite" className={styles.status}>
        {status}
      </p>
    </form>
  );
}
