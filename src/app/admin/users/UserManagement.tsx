"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Database,
  FilePenLine,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import {
  getAccountRole,
  normalizeUserRole,
  userRoles,
  type UserRole,
} from "@/lib/userRoles";
import shell from "../AdminDashboard.module.css";
import styles from "./UserManagement.module.css";

type StatusKind = "success" | "error" | "info";

type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp | null;
};

type SignUpResponse = {
  localId?: string;
  error?: {
    message?: string;
  };
};

function getSignUpError(message?: string) {
  if (message === "EMAIL_EXISTS") {
    return "Email tersebut sudah digunakan oleh akun lain.";
  }
  if (message?.startsWith("WEAK_PASSWORD")) {
    return "Password harus terdiri dari minimal 6 karakter.";
  }
  if (message === "INVALID_EMAIL") {
    return "Format email tidak valid.";
  }
  if (message === "OPERATION_NOT_ALLOWED") {
    return "Pembuatan akun Firebase Auth belum diaktifkan.";
  }
  if (message === "API_KEY_INVALID") {
    return "Konfigurasi Firebase API key tidak valid.";
  }
  return message
    ? `Firebase Auth menolak permintaan: ${message}`
    : "Firebase Auth tidak dapat membuat akun.";
}

async function createAuthAccount(email: string, password: string) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error("Konfigurasi NEXT_PUBLIC_FIREBASE_API_KEY belum tersedia.");
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    },
  );
  const body = (await response.json()) as SignUpResponse;

  if (!response.ok || !body.localId) {
    throw new Error(getSignUpError(body.error?.message));
  }

  return body.localId;
}

async function fetchUserProfiles(): Promise<UserProfile[]> {
  const snapshot = await getDocs(collection(db, "users"));
  const profiles = snapshot.docs
    .map((document) => {
      const data = document.data();
      const profileRole = normalizeUserRole(data.role);
      if (!profileRole) {
        return null;
      }
      return {
        uid: document.id,
        name:
          typeof data.name === "string" && data.name
            ? data.name
            : "Tanpa nama",
        email: typeof data.email === "string" ? data.email : "",
        role: profileRole,
        createdAt:
          data.createdAt instanceof Timestamp ? data.createdAt : null,
      };
    })
    .filter((profile): profile is UserProfile => profile !== null);

  profiles.sort(
    (a, b) =>
      (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0),
  );
  return profiles;
}

export function UserManagement() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [role, setRole] = useState<UserRole>("Siswa");
  const [isCreating, setIsCreating] = useState(false);
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<StatusKind>("info");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [listError, setListError] = useState("");

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      setStatusKind("error");
      setStatus("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      const accountRole = await getAccountRole(user);
      if (!active) {
        return;
      }
      if (accountRole === "Admin") {
        setIsAuthorized(true);
      } else {
        router.replace("/login");
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const loadUsers = useCallback(async () => {
    try {
      const profiles = await fetchUserProfiles();
      setUsers(profiles);
    } catch {
      setListError(
        "Daftar pengguna gagal dimuat. Periksa izin Firestore dan koneksi.",
      );
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthorized) {
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const profiles = await fetchUserProfiles();
        if (active) {
          setUsers(profiles);
        }
      } catch {
        if (active) {
          setListError(
            "Daftar pengguna gagal dimuat. Periksa izin Firestore dan koneksi.",
          );
        }
      } finally {
        if (active) {
          setIsLoadingUsers(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("");
    setIsCreating(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!name || !email || password.length < 6) {
      setStatusKind("error");
      setStatus("Nama, email, dan password (minimal 6 karakter) wajib diisi.");
      setIsCreating(false);
      return;
    }

    try {
      const uid = await createAuthAccount(email, password);

      try {
        await setDoc(doc(db, "users", uid), {
          uid,
          name,
          email,
          role,
          createdAt: serverTimestamp(),
        });
      } catch {
        setStatusKind("error");
        setStatus(
          "Akun Auth berhasil dibuat, tetapi profil Firestore gagal disimpan. Periksa izin Firestore dan coba simpan ulang.",
        );
        setIsCreating(false);
        return;
      }

      form.reset();
      setRole("Siswa");
      setStatusKind("success");
      setStatus(`Akun ${name} dengan role ${role} berhasil dibuat.`);
      setListError("");
      await loadUsers();
    } catch (error) {
      setStatusKind("error");
      setStatus(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat membuat akun.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  if (!isAuthorized) {
    return (
      <div className={shell.loading}>
        <span className={shell.loadingSpinner} />
        Memeriksa akses admin...
      </div>
    );
  }

  return (
    <div className={shell.page}>
      <aside
        className={`${shell.sidebar} ${isMenuOpen ? shell.sidebarOpen : ""}`}
      >
        <div className={shell.sidebarHeader}>
          <Link href="/" className={shell.brand}>
            <Image
              src="/tkj-logo.png"
              alt="Logo TKJ SMKN 2 Kolaka"
              width={46}
              height={46}
              className={shell.logo}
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
            className={shell.closeMenu}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <nav className={shell.navigation} aria-label="Navigasi admin">
          <p className={shell.navigationLabel}>Menu Utama</p>
          <Link href="/admin" className={shell.navigationItem}>
            <LayoutDashboard aria-hidden="true" size={19} />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/admin/users"
            className={`${shell.navigationItem} ${shell.active}`}
          >
            <Users aria-hidden="true" size={19} />
            <span>Pengguna</span>
            <span className={shell.activeDot} />
          </Link>
          <Link href="/admin/profile" className={shell.navigationItem}>
            <FilePenLine aria-hidden="true" size={19} />
            <span>Input Profil</span>
          </Link>
          <Link href="/admin/inventory" className={shell.navigationItem}>
            <Database aria-hidden="true" size={19} />
            <span>Inventaris Aset</span>
          </Link>
          <button type="button" className={shell.navigationItem}>
            <BookOpen aria-hidden="true" size={19} />
            <span>LMS</span>
          </button>
          <button type="button" className={shell.navigationItem}>
            <BriefcaseBusiness aria-hidden="true" size={19} />
            <span>PKL</span>
          </button>
          <button type="button" className={shell.navigationItem}>
            <Award aria-hidden="true" size={19} />
            <span>UKK</span>
          </button>
        </nav>

        <div className={shell.sidebarFooter}>
          <button type="button" className={shell.navigationItem}>
            <Settings aria-hidden="true" size={19} />
            <span>Pengaturan</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={shell.navigationItem}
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
          className={shell.overlay}
        />
      ) : null}

      <main className={shell.main}>
        <header className={shell.topbar}>
          <div className={shell.topbarLeft}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Buka menu"
              className={shell.menuButton}
            >
              <Menu aria-hidden="true" size={21} />
            </button>
            <div>
              <p className={shell.greeting}>Panel Administrasi</p>
              <h1 className={shell.pageTitle}>Manajemen Pengguna</h1>
            </div>
          </div>
          <div className={shell.topbarActions}>
            <label className={shell.search}>
              <Search aria-hidden="true" size={18} />
              <input
                type="search"
                placeholder="Cari data..."
                aria-label="Cari data"
              />
            </label>
            <button
              type="button"
              aria-label="Notifikasi"
              className={shell.iconButton}
            >
              <Bell aria-hidden="true" size={20} />
              <span className={shell.notificationDot} />
            </button>
            <div className={shell.profile}>
              <span className={shell.avatar}>AD</span>
              <span className={shell.profileText}>
                <strong>Administrator</strong>
                <small>Admin Portal</small>
              </span>
            </div>
          </div>
        </header>

        <div className={shell.content}>
          <section className={shell.sectionHeading}>
            <div>
              <p className={shell.sectionEyebrow}>Administrasi Akun</p>
              <h2>Buat pengguna berdasarkan role</h2>
            </div>
          </section>

          <div className={styles.layout}>
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>Buat Akun Baru</h2>
                  <p>
                    Akun Firebase Auth dan profil pengguna akan dibuat
                    bersamaan.
                  </p>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.field}>
                  <label htmlFor="name">Nama lengkap</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Masukkan nama lengkap"
                    required
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nama@sekolah.sch.id"
                    required
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="password">Password awal</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    required
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="role">Role pengguna</label>
                  <select
                    id="role"
                    name="role"
                    value={role}
                    onChange={(event) =>
                      setRole(event.target.value as UserRole)
                    }
                    required
                    className={styles.input}
                  >
                    {userRoles.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isCreating}
                  className={styles.submitButton}
                >
                  <UserPlus aria-hidden="true" size={18} />
                  {isCreating ? "Membuat akun..." : "Buat pengguna"}
                </button>

                {status ? (
                  <p
                    aria-live="polite"
                    className={`${styles.status} ${
                      statusKind === "success"
                        ? styles.statusSuccess
                        : statusKind === "error"
                          ? styles.statusError
                          : styles.statusInfo
                    }`}
                  >
                    {statusKind === "success" ? (
                      <CheckCircle2 aria-hidden="true" size={18} />
                    ) : statusKind === "error" ? (
                      <AlertCircle aria-hidden="true" size={18} />
                    ) : null}
                    <span>{status}</span>
                  </p>
                ) : null}
              </form>
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>Pengguna Terdaftar</h2>
                  <p>Profil pengguna yang tersimpan di Firestore.</p>
                </div>
              </div>

              {listError ? (
                <p className={styles.listError}>{listError}</p>
              ) : isLoadingUsers ? (
                <p className={styles.empty}>Memuat pengguna...</p>
              ) : users.length === 0 ? (
                <p className={styles.empty}>Belum ada pengguna terdaftar.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Pengguna</th>
                        <th>Role</th>
                        <th>Dibuat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.uid}>
                          <td>
                            <span className={styles.userName}>{user.name}</span>
                            <span className={styles.userEmail}>
                              {user.email || user.uid}
                            </span>
                          </td>
                          <td>
                            <span className={styles.roleBadge}>{user.role}</span>
                          </td>
                          <td>
                            {user.createdAt
                              ? user.createdAt
                                  .toDate()
                                  .toLocaleDateString("id-ID")
                              : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
