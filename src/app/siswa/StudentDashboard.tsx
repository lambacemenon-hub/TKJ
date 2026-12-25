"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signOut,
  updateEmail,
  updatePassword,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  KeyRound,
  LogOut,
  Mail,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { isPklEligibleClass } from "@/lib/pkl";
import { getAccountRole } from "@/lib/userRoles";
import { StudentLms } from "./StudentLms";
import { StudentPkl } from "./StudentPkl";
import styles from "../admin/AdminDashboard.module.css";
import dialogStyles from "./StudentDashboard.module.css";

const studentMenuItems = [
  {
    label: "LMS",
    icon: BookOpen,
    description: "Materi dan aktivitas pembelajaran.",
  },
  {
    label: "PKL",
    icon: BriefcaseBusiness,
    description: "Informasi Praktik Kerja Lapangan.",
  },
  {
    label: "UKK",
    icon: Award,
    description: "Informasi Uji Kompetensi Keahlian.",
  },
] as const;

type StudentModule = (typeof studentMenuItems)[number]["label"];

type AccountStatus = {
  kind: "success" | "error";
  message: string;
};

function getAccountUpdateError(error: unknown) {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : "";

  if (code === "auth/email-already-in-use") {
    return "Email tersebut sudah digunakan akun lain.";
  }
  if (code === "auth/invalid-email") {
    return "Format email tidak valid.";
  }
  if (
    code === "auth/wrong-password" ||
    code === "auth/invalid-credential"
  ) {
    return "Password saat ini tidak sesuai.";
  }
  if (code === "auth/requires-recent-login") {
    return "Sesi sudah terlalu lama. Keluar lalu masuk kembali sebelum mengubah akun.";
  }
  if (code === "auth/weak-password") {
    return "Password baru harus terdiri dari minimal 6 karakter.";
  }
  return error instanceof Error
    ? error.message
    : "Perubahan akun gagal. Periksa koneksi dan coba kembali.";
}

export function StudentDashboard() {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeModule, setActiveModule] = useState<StudentModule>("LMS");
  const [currentEmail, setCurrentEmail] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [currentName, setCurrentName] = useState("");
  const [currentStudentId, setCurrentStudentId] = useState("");
  const [currentClassName, setCurrentClassName] = useState("");
  const [currentGender, setCurrentGender] = useState("");
  const [authorizationError, setAuthorizationError] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [accountStatus, setAccountStatus] = useState<AccountStatus | null>(null);
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [welcomeError, setWelcomeError] = useState("");
  const [isSavingWelcome, setIsSavingWelcome] = useState(false);

  const canAccessPkl = isPklEligibleClass(currentClassName);
  const availableStudentMenuItems = canAccessPkl
    ? studentMenuItems
    : studentMenuItems.filter((item) => item.label === "LMS");
  const selectedModule = availableStudentMenuItems.find(
    (item) => item.label === activeModule,
  );
  const isUpdatingAccount = isUpdatingEmail || isUpdatingPassword;

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      window.alert("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) {
        return;
      }
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const role = await getAccountRole(user);
        if (!active) {
          return;
        }
        if (role !== "Siswa") {
          router.replace("/login");
          return;
        }

        const profile = await getDoc(doc(db, "users", user.uid));
        if (!active) {
          return;
        }
        if (!profile.exists() || profile.data().role !== "Siswa") {
          router.replace("/login");
          return;
        }

        const profileData = profile.data();
        setCurrentEmail(
          typeof profileData.email === "string"
            ? profileData.email
            : user.email ?? "",
        );
        setCurrentName(
          typeof profileData.name === "string" ? profileData.name : "",
        );
        setCurrentStudentId(
          typeof profileData.studentId === "string"
            ? profileData.studentId
            : "",
        );
        const profileClassName =
          typeof profileData.className === "string"
            ? profileData.className
            : "";
        setCurrentClassName(profileClassName);
        setActiveModule(
          isPklEligibleClass(profileClassName) ? "PKL" : "LMS",
        );
        setCurrentGender(
          typeof profileData.gender === "string" ? profileData.gender : "",
        );
        setCurrentUserId(user.uid);
        setShowWelcomeModal(profile.data().welcomeModalSeen !== true);
        setIsAuthorized(true);
      } catch {
        if (active) {
          setAuthorizationError(
            "Data akun siswa gagal dimuat. Periksa koneksi dan izin Firestore.",
          );
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const handleUpdateEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountStatus(null);
    setIsUpdatingEmail(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const nextEmail = String(formData.get("email") ?? "").trim();
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const user = auth.currentUser;

    if (!user?.email || !nextEmail || !currentPassword) {
      setAccountStatus({
        kind: "error",
        message: "Email baru dan password saat ini wajib diisi.",
      });
      setIsUpdatingEmail(false);
      return;
    }

    if (nextEmail.toLowerCase() === user.email.toLowerCase()) {
      setAccountStatus({
        kind: "error",
        message: "Email baru sama dengan email akun saat ini.",
      });
      setIsUpdatingEmail(false);
      return;
    }

    let authEmailChanged = false;
    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, currentPassword),
      );
      await updateEmail(user, nextEmail);
      authEmailChanged = true;
      setCurrentEmail(nextEmail);
      await user.getIdToken(true);
      await updateDoc(doc(db, "users", user.uid), { email: nextEmail });
      form.reset();
      setAccountStatus({
        kind: "success",
        message: "Email akun berhasil diperbarui.",
      });
    } catch (error) {
      setAccountStatus({
        kind: "error",
        message: authEmailChanged
          ? `Email login telah berubah menjadi ${nextEmail}, tetapi profil Firestore gagal disinkronkan. Pastikan rules Firestore terbaru sudah diterapkan.`
          : getAccountUpdateError(error),
      });
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleUpdatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountStatus(null);
    setIsUpdatingPassword(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    const user = auth.currentUser;

    if (!user?.email || !currentPassword || newPassword.length < 6) {
      setAccountStatus({
        kind: "error",
        message: "Password saat ini dan password baru minimal 6 karakter wajib diisi.",
      });
      setIsUpdatingPassword(false);
      return;
    }
    if (newPassword !== confirmPassword) {
      setAccountStatus({
        kind: "error",
        message: "Konfirmasi password baru tidak cocok.",
      });
      setIsUpdatingPassword(false);
      return;
    }

    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, currentPassword),
      );
      await updatePassword(user, newPassword);
      form.reset();
      setAccountStatus({
        kind: "success",
        message: "Password akun berhasil diperbarui.",
      });
    } catch (error) {
      setAccountStatus({
        kind: "error",
        message: getAccountUpdateError(error),
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDismissWelcome = async () => {
    const user = auth.currentUser;
    if (!user) {
      router.replace("/login");
      return;
    }

    setWelcomeError("");
    setIsSavingWelcome(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        welcomeModalSeen: true,
      });
      setShowWelcomeModal(false);
    } catch {
      setWelcomeError(
        "Status belum tersimpan. Periksa koneksi dan pastikan rules Firestore terbaru sudah diterapkan.",
      );
    } finally {
      setIsSavingWelcome(false);
    }
  };

  if (!isAuthorized) {
    return (
      <div className={styles.loading}>
        <span className={styles.loadingSpinner} />
        {authorizationError || "Memeriksa sesi siswa..."}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <aside
        className={`${styles.sidebar} ${isMenuOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.sidebarHeader}>
          <div className={styles.brand}>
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
              <small>Portal Siswa</small>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Tutup menu"
            className={styles.closeMenu}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <nav className={styles.navigation} aria-label="Menu siswa">
          <p className={styles.navigationLabel}>Menu Siswa</p>
          {availableStudentMenuItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              aria-current={activeModule === label ? "page" : undefined}
              onClick={() => {
                setActiveModule(label);
                setIsMenuOpen(false);
              }}
              className={`${styles.navigationItem} ${
                activeModule === label ? styles.active : ""
              }`}
            >
              <Icon aria-hidden="true" size={19} />
              <span>{label}</span>
              {activeModule === label ? (
                <span className={styles.activeDot} />
              ) : null}
            </button>
          ))}
        </nav>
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
              <p className={styles.greeting}>Portal Siswa</p>
              <h1 className={styles.pageTitle}>
                {selectedModule?.label ?? "Layanan Siswa TKJ"}
              </h1>
            </div>
          </div>
          <div className={styles.topbarActions}>
            <button
              type="button"
              onClick={() => {
                setAccountStatus(null);
                setIsSettingsOpen(true);
              }}
              aria-label="Pengaturan akun"
              title="Pengaturan akun"
              className={styles.iconButton}
            >
              <Settings aria-hidden="true" size={19} />
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Keluar"
              title="Keluar"
              className={styles.iconButton}
            >
              <LogOut aria-hidden="true" size={19} />
            </button>
          </div>
        </header>

        <div className={styles.content}>
          <section
            className={`${styles.heroCard} ${dialogStyles.waveCard} ${dialogStyles.heroWaveCard}`}
          >
            <div>
              <p className={styles.heroEyebrow}>Portal Siswa</p>
              <h2>Selamat datang di layanan siswa TKJ</h2>
              <p>
                {canAccessPkl
                  ? "Pilih LMS, PKL, atau UKK melalui menu siswa untuk melanjutkan."
                  : "Akun kelas X dan XI hanya dapat mengakses LMS."}
              </p>
            </div>
            <svg
              className={dialogStyles.waveEdge}
              viewBox="0 0 1440 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                fill="#f6f8f8"
                d="M0 18 C160 18 300 78 520 78 C720 78 790 18 1010 18 C1190 18 1290 70 1440 70 V100 H0 Z"
              />
              <path
                className={dialogStyles.waveContour}
                d="M0 18 C160 18 300 78 520 78 C720 78 790 18 1010 18 C1190 18 1290 70 1440 70"
              />
            </svg>
          </section>

          <section
            className={`${styles.panel} ${dialogStyles.waveCard} ${
              dialogStyles.moduleWaveCard
            }`}
            aria-live="polite"
          >
            {activeModule === "LMS" || !canAccessPkl ? (
              <StudentLms
                key={currentUserId}
                studentId={currentUserId}
              />
            ) : activeModule === "PKL" ? (
              <StudentPkl
                key={currentUserId}
                studentUid={currentUserId}
                studentName={currentName}
                studentId={currentStudentId}
                className={currentClassName}
                studentGender={currentGender}
              />
            ) : (
              <>
                <p>{selectedModule?.description}</p>
                <p>Halaman modul ini belum tersedia.</p>
              </>
            )}
            <svg
              className={dialogStyles.waveEdge}
              viewBox="0 0 1440 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                fill="#f6f8f8"
                d="M0 18 C160 18 300 78 520 78 C720 78 790 18 1010 18 C1190 18 1290 70 1440 70 V100 H0 Z"
              />
            </svg>
          </section>
        </div>
      </main>

      {showWelcomeModal ? (
        <div className={dialogStyles.modalBackdrop}>
          <section
            className={dialogStyles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-welcome-title"
            aria-describedby="student-welcome-description"
          >
            <div className={dialogStyles.modalHeader}>
              <div>
                <p className={dialogStyles.modalEyebrow}>Portal Siswa</p>
                <h2
                  id="student-welcome-title"
                  className={dialogStyles.modalTitle}
                >
                  Selamat datang!
                </h2>
              </div>
            </div>
            <p
              id="student-welcome-description"
              className={dialogStyles.welcomeText}
            >
              Selamat datang di Portal TKJ SMKN 2 Kolaka. Anda bisa mengubah
              akun melalui menu Pengaturan.
            </p>
            {welcomeError ? (
              <p className={`${dialogStyles.status} ${dialogStyles.statusError}`} role="alert">
                {welcomeError}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => void handleDismissWelcome()}
              disabled={isSavingWelcome}
              className={`${dialogStyles.submitButton} ${dialogStyles.welcomeButton}`}
            >
              {isSavingWelcome ? "Menyimpan..." : "Mengerti"}
            </button>
            {welcomeError ? (
              <button
                type="button"
                onClick={() => setShowWelcomeModal(false)}
                className={`${dialogStyles.secondaryButton} ${dialogStyles.welcomeButton}`}
              >
                Lanjutkan tanpa menyimpan
              </button>
            ) : null}
          </section>
        </div>
      ) : null}

      {isSettingsOpen ? (
        <div className={dialogStyles.modalBackdrop}>
          <section
            className={`${dialogStyles.modal} ${dialogStyles.accountModal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-settings-title"
          >
            <div className={dialogStyles.modalHeader}>
              <div>
                <p className={dialogStyles.modalEyebrow}>Pengaturan</p>
                <h2
                  id="student-settings-title"
                  className={dialogStyles.modalTitle}
                >
                  Ubah Akun
                </h2>
                <p className={dialogStyles.modalDescription}>
                  Perbarui email login atau password akun siswa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Tutup pengaturan"
                className={dialogStyles.closeButton}
              >
                <X aria-hidden="true" size={19} />
              </button>
            </div>

            {accountStatus ? (
              <p
                aria-live="polite"
                className={`${dialogStyles.status} ${
                  accountStatus.kind === "success"
                    ? dialogStyles.statusSuccess
                    : dialogStyles.statusError
                }`}
              >
                {accountStatus.message}
              </p>
            ) : null}

            <div className={dialogStyles.accountGrid}>
              <section className={dialogStyles.accountSection}>
                <h3 className={dialogStyles.sectionTitle}>
                  <Mail aria-hidden="true" size={17} /> Ubah email
                </h3>
                <p className={dialogStyles.sectionDescription}>
                  Email akun saat ini: {currentEmail || "Tidak tersedia"}
                </p>
                <form
                  className={dialogStyles.form}
                  onSubmit={(event) => void handleUpdateEmail(event)}
                >
                  <div className={dialogStyles.field}>
                    <label
                      htmlFor="student-new-email"
                      className={dialogStyles.label}
                    >
                      Email baru
                    </label>
                    <input
                      id="student-new-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      className={dialogStyles.input}
                    />
                  </div>
                  <div className={dialogStyles.field}>
                    <label
                      htmlFor="student-email-current-password"
                      className={dialogStyles.label}
                    >
                      Password saat ini
                    </label>
                    <input
                      id="student-email-current-password"
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      required
                      className={dialogStyles.input}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isUpdatingAccount}
                    className={dialogStyles.submitButton}
                  >
                    {isUpdatingEmail ? "Menyimpan email..." : "Simpan email"}
                  </button>
                </form>
              </section>

              <section className={dialogStyles.accountSection}>
                <h3 className={dialogStyles.sectionTitle}>
                  <KeyRound aria-hidden="true" size={17} /> Ubah password
                </h3>
                <p className={dialogStyles.sectionDescription}>
                  Masukkan password saat ini untuk mengonfirmasi perubahan.
                </p>
                <form
                  className={dialogStyles.form}
                  onSubmit={(event) => void handleUpdatePassword(event)}
                >
                  <div className={dialogStyles.field}>
                    <label
                      htmlFor="student-password-current"
                      className={dialogStyles.label}
                    >
                      Password saat ini
                    </label>
                    <input
                      id="student-password-current"
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      required
                      className={dialogStyles.input}
                    />
                  </div>
                  <div className={dialogStyles.field}>
                    <label
                      htmlFor="student-password-new"
                      className={dialogStyles.label}
                    >
                      Password baru
                    </label>
                    <input
                      id="student-password-new"
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      required
                      className={dialogStyles.input}
                    />
                  </div>
                  <div className={dialogStyles.field}>
                    <label
                      htmlFor="student-password-confirm"
                      className={dialogStyles.label}
                    >
                      Konfirmasi password baru
                    </label>
                    <input
                      id="student-password-confirm"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      required
                      className={dialogStyles.input}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isUpdatingAccount}
                    className={dialogStyles.submitButton}
                  >
                    {isUpdatingPassword
                      ? "Menyimpan password..."
                      : "Simpan password"}
                  </button>
                </form>
              </section>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
