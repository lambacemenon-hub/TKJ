"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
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
  Download,
  FileSpreadsheet,
  FileText,
  FilePenLine,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Search,
  Upload,
  UserPlus,
  Users,
  Trash2,
  X,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import {
  canAccessAdminWorkspace,
  canManageAdminContent,
  getAccountRole,
  normalizeUserRole,
  userRoles,
  type UserRole,
} from "@/lib/userRoles";
import { AdminAccountMenu } from "../AdminAccountMenu";
import shell from "../AdminDashboard.module.css";
import {
  downloadStudentExcel,
  downloadStudentPdf,
  downloadStudentTemplate,
  readStudentImportFile,
  studentClasses,
  studentGenders,
  type StudentExportRow,
} from "./studentSpreadsheet";
import styles from "./UserManagement.module.css";

const studentLevels = ["X", "XI", "XII"] as const;

type StatusKind = "success" | "error" | "info";
type AccountMode = "student" | "user";
type RegisteredView = "users" | "students";
type StudentLevelFilter = "all" | (typeof studentLevels)[number];
type StudentGenderFilter = "all" | (typeof studentGenders)[number];
type UserCreationRole = Exclude<UserRole, "Siswa">;

type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  studentId: string;
  className: string;
  gender: string;
  createdAt: Timestamp | null;
};

const userCreationRoles = userRoles.filter(
  (item): item is UserCreationRole => item !== "Siswa",
);

type SignUpResponse = {
  localId?: string;
  error?: {
    message?: string;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function requestUserApi(
  uid: string,
  method: "PATCH" | "DELETE",
  payload?: { name: string; email: string; role: UserCreationRole },
) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Sesi admin berakhir. Silakan masuk kembali.");
  }

  const headers = new Headers({
    Authorization: `Bearer ${await user.getIdToken()}`,
  });
  if (payload !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
    method,
    headers,
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("Respons server pengguna tidak valid.");
  }

  if (!response.ok) {
    throw new Error(
      isRecord(result) && typeof result.error === "string"
        ? result.error
        : "Permintaan pengguna gagal diproses.",
    );
  }

  const successField = method === "PATCH" ? "updated" : "deleted";
  if (!isRecord(result) || result[successField] !== true) {
    throw new Error("Server tidak mengonfirmasi perubahan pengguna.");
  }
}

function getSignUpError(message?: string) {
  if (message === "EMAIL_EXISTS") {
    return "Email tersebut sudah digunakan oleh akun lain.";
  }
  if (message === "INVALID_LOGIN_CREDENTIALS") {
    return "Email akun sudah ada, tetapi password yang dimasukkan tidak cocok.";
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

async function signInExistingAuthAccount(email: string, password: string) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error("Konfigurasi NEXT_PUBLIC_FIREBASE_API_KEY belum tersedia.");
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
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
    if (body.error?.message === "EMAIL_EXISTS") {
      return signInExistingAuthAccount(email, password);
    }
    throw new Error(getSignUpError(body.error?.message));
  }

  return body.localId;
}

type NewUserProfile = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  student?: {
    studentId: string;
    className: string;
    gender: string;
  };
};

async function saveNewUserProfile({
  name,
  email,
  password,
  role,
  student,
}: NewUserProfile) {
  const uid = await createAuthAccount(email, password);
  const userDocument = doc(db, "users", uid);

  let existingProfile;
  try {
    existingProfile = await getDoc(userDocument);
  } catch {
    throw new Error(
      "Akun Auth berhasil dibuat, tetapi izin untuk memeriksa profil Firestore ditolak. Deploy rules Firestore terbaru, lalu coba lagi.",
    );
  }

  if (existingProfile.exists()) {
    throw new Error(
      "Akun dengan email tersebut sudah memiliki profil. Gunakan email lain.",
    );
  }

  try {
    await setDoc(userDocument, {
      uid,
      name,
      email,
      role,
      createdAt: serverTimestamp(),
      ...(student ?? {}),
    });
  } catch {
    throw new Error(
      "Akun Auth berhasil dibuat, tetapi profil Firestore gagal disimpan. Deploy rules Firestore terbaru, lalu coba lagi; akun Auth yang sudah ada akan dipulihkan otomatis.",
    );
  }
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
        studentId:
          typeof data.studentId === "string" ? data.studentId : "",
        className:
          typeof data.className === "string" ? data.className : "",
        gender: typeof data.gender === "string" ? data.gender : "",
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
  const [accountRole, setAccountRole] = useState<UserRole | null>(null);
  const [role, setRole] = useState<UserCreationRole>("Guru");
  const [accountMode, setAccountMode] = useState<AccountMode>("user");
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<
    "excel" | "pdf" | null
  >(null);
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<StatusKind>("info");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<UserCreationRole>("Guru");
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [deletingUserUid, setDeletingUserUid] = useState<string | null>(null);
  const [registeredView, setRegisteredView] =
    useState<RegisteredView>("users");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentLevel, setStudentLevel] =
    useState<StudentLevelFilter>("all");
  const [studentGender, setStudentGender] =
    useState<StudentGenderFilter>("all");
  const [studentActionMessage, setStudentActionMessage] = useState("");
  const [studentActionError, setStudentActionError] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [listError, setListError] = useState("");
  const importInputRef = useRef<HTMLInputElement>(null);

  const studentUsers = users.filter((user) => user.role === "Siswa");
  const nonStudentUsers = users.filter((user) => user.role !== "Siswa");
  const normalizedSearch = studentSearch.trim().toLocaleLowerCase();
  const filteredStudents = studentUsers.filter((student) => {
    const matchesSearch =
      !normalizedSearch ||
      [
        student.name,
        student.studentId,
        student.className,
        student.gender,
        student.email,
      ].some((value) => value.toLocaleLowerCase().includes(normalizedSearch));
    const matchesLevel =
      studentLevel === "all" ||
      student.className.split(/\s+/)[0] === studentLevel;
    const matchesGender =
      studentGender === "all" || student.gender === studentGender;

    return matchesSearch && matchesLevel && matchesGender;
  });
  const isCreatingAccount = isCreating || isImporting;
  const isFormBusy = isCreatingAccount || isDownloadingTemplate;
  const canManageUsers = canManageAdminContent(accountRole);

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
      if (canAccessAdminWorkspace(accountRole)) {
        setAccountRole(accountRole);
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
      setListError("");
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
    if (!canManageUsers) {
      setStatusKind("error");
    setStatus("Hanya Admin atau Kepala Program yang dapat menambahkan pengguna.");
      return;
    }
    setStatus("");
    setIsCreating(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const studentId = String(formData.get("studentId") ?? "").trim();
    const studentClass = String(formData.get("studentClass") ?? "");
    const gender = String(formData.get("gender") ?? "");
    const email =
      accountMode === "student"
        ? `${studentId}@siswa.tkj`
        : String(formData.get("email") ?? "").trim();
    const password =
      accountMode === "student"
        ? studentId
        : String(formData.get("password") ?? "");
    const accountRole = accountMode === "student" ? "Siswa" : role;

    if (accountMode === "student") {
      if (!name || !/^\d{6,}$/.test(studentId) || !studentClass || !gender) {
        setStatusKind("error");
        setStatus(
          "Nama, NIS/NISN minimal 6 angka, kelas, dan jenis kelamin wajib diisi.",
        );
        setIsCreating(false);
        return;
      }
    } else if (!name || !email || password.length < 6) {
      setStatusKind("error");
      setStatus("Nama, email, dan password (minimal 6 karakter) wajib diisi.");
      setIsCreating(false);
      return;
    }

    try {
      await saveNewUserProfile({
        name,
        email,
        password,
        role: accountRole,
        ...(accountMode === "student"
          ? {
              student: {
                studentId,
                className: studentClass,
                gender,
              },
            }
          : {}),
      });

      form.reset();
      setRole("Guru");
      setStatusKind("success");
      setStatus(
        accountMode === "student"
          ? `Akun siswa ${name} berhasil dibuat. Email: ${email}; password awal: ${studentId}.`
          : `Akun ${name} dengan role ${accountRole} berhasil dibuat.`,
      );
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

  const openEditUser = (user: UserProfile) => {
    if (!canManageUsers) return;
    setEditingUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role === "Siswa" ? "Guru" : user.role);
  };

  const handleEditUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManageUsers || !editingUser) return;

    setIsSavingUser(true);
    setStatus("");
    try {
      await requestUserApi(editingUser.uid, "PATCH", {
        name: editName.trim(),
        email: editEmail.trim(),
        role: editRole,
      });
      setEditingUser(null);
      setStatusKind("success");
      setStatus(`Data ${editName.trim()} berhasil diperbarui.`);
      await loadUsers();
    } catch (error) {
      setStatusKind("error");
      setStatus(
        error instanceof Error
          ? error.message
          : "Data pengguna gagal diperbarui.",
      );
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: UserProfile) => {
    if (!canManageUsers) return;
    if (user.uid === auth.currentUser?.uid) {
      setStatusKind("error");
      setStatus("Akun yang sedang digunakan tidak dapat dihapus.");
      return;
    }
    if (!window.confirm(`Hapus akun ${user.name} secara permanen?`)) return;

    setDeletingUserUid(user.uid);
    setStatus("");
    try {
      await requestUserApi(user.uid, "DELETE");
      setStatusKind("success");
      setStatus(`Akun ${user.name} berhasil dihapus.`);
      await loadUsers();
    } catch (error) {
      setStatusKind("error");
      setStatus(
        error instanceof Error ? error.message : "Akun pengguna gagal dihapus.",
      );
    } finally {
      setDeletingUserUid(null);
    }
  };

  const handleDownloadTemplate = async () => {
    if (!canManageUsers) {
      setStatusKind("error");
      setStatus("Hanya Admin atau Kepala Program yang dapat mengelola akun pengguna.");
      return;
    }
    setIsDownloadingTemplate(true);
    setStatus("");
    try {
      await downloadStudentTemplate();
      setStatusKind("success");
      setStatus("Format Excel akun siswa berhasil diunduh.");
    } catch (error) {
      setStatusKind("error");
      setStatus(
        error instanceof Error
          ? error.message
          : "Format Excel gagal diunduh.",
      );
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleImportStudents = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    if (!canManageUsers) {
      setStatusKind("error");
      setStatus("Hanya Admin atau Kepala Program yang dapat mengimpor akun siswa.");
      input.value = "";
      return;
    }

    setIsImporting(true);
    setStatus("");
    try {
      const { students: importedStudents, errors } =
        await readStudentImportFile(file);
      if (importedStudents.length === 0) {
        setStatusKind(errors.length > 0 ? "error" : "info");
        setStatus(
          errors.length > 0
            ? `Tidak ada data valid untuk diimpor. ${errors.slice(0, 5).join(" ")}`
            : "File tidak berisi data siswa.",
        );
        return;
      }

      const failures = [...errors];
      let createdCount = 0;
      for (const [index, student] of importedStudents.entries()) {
        setStatusKind("info");
        setStatus(
          `Mengimpor akun siswa ${index + 1} dari ${importedStudents.length}...`,
        );
        try {
          await saveNewUserProfile({
            name: student.name,
            email: `${student.studentId}@siswa.tkj`,
            password: student.studentId,
            role: "Siswa",
            student: {
              studentId: student.studentId,
              className: student.className,
              gender: student.gender,
            },
          });
          createdCount += 1;
        } catch (error) {
          failures.push(
            `Baris ${student.rowNumber}: ${
              error instanceof Error
                ? error.message
                : "Gagal membuat akun."
            }`,
          );
        }
      }

      await loadUsers();
      setRegisteredView("students");
      const failureDetails = failures.slice(0, 4).join(" ");
      const moreFailures =
        failures.length > 4 ? ` Dan ${failures.length - 4} error lainnya.` : "";
      setStatusKind(
        failures.length === 0
          ? "success"
          : createdCount > 0
            ? "info"
            : "error",
      );
      setStatus(
        `Impor selesai: ${createdCount} berhasil, ${failures.length} gagal. ${failureDetails}${moreFailures}`,
      );
    } catch (error) {
      setStatusKind("error");
      setStatus(
        error instanceof Error
          ? error.message
          : "File siswa gagal dibaca.",
      );
    } finally {
      input.value = "";
      setIsImporting(false);
    }
  };

  const handleExportStudents = async (format: "excel" | "pdf") => {
    const exportRows: StudentExportRow[] = filteredStudents.map((student) => ({
      name: student.name,
      studentId: student.studentId,
      className: student.className,
      gender: student.gender,
      email: student.email,
      createdAt: student.createdAt
        ? student.createdAt.toDate().toLocaleDateString("id-ID")
        : "-",
    }));

    setExportingFormat(format);
    setStudentActionMessage("");
    try {
      if (format === "excel") {
        await downloadStudentExcel(exportRows);
      } else {
        await downloadStudentPdf(exportRows);
      }
      setStudentActionError(false);
      setStudentActionMessage(
        `${exportRows.length} data siswa berhasil diekspor ke ${
          format === "excel" ? "Excel" : "PDF"
        }.`,
      );
    } catch (error) {
      setStudentActionError(true);
      setStudentActionMessage(
        error instanceof Error
          ? error.message
          : "Data siswa gagal diekspor.",
      );
    } finally {
      setExportingFormat(null);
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
          <Link href="/admin/lms" className={shell.navigationItem}>
            <BookOpen aria-hidden="true" size={19} />
            <span>LMS</span>
          </Link>
          <Link href="/admin/pkl" className={shell.navigationItem}>
            <BriefcaseBusiness aria-hidden="true" size={19} />
            <span>PKL</span>
          </Link>
          <Link href="/admin/ukk" className={shell.navigationItem}>
            <Award aria-hidden="true" size={19} />
            <span>UKK</span>
          </Link>
        </nav>

        <div className={shell.sidebarFooter}>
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
            <AdminAccountMenu onLogout={() => void handleLogout()} />
          </div>
        </header>

        <div className={shell.content}>
          <section className={shell.sectionHeading}>
            <div>
              <p className={shell.sectionEyebrow}>Administrasi Akun</p>
              <h2>
                {canManageUsers
                  ? "Buat pengguna berdasarkan role"
                  : "Daftar pengguna terdaftar"}
              </h2>
            </div>
          </section>

          <div
            className={`${styles.layout} ${
              canManageUsers ? "" : styles.readOnlyLayout
            }`}
          >
            {canManageUsers ? (
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>
                    {accountMode === "student"
                      ? "Buat Akun Siswa"
                      : "Buat Akun Pengguna"}
                  </h2>
                  <p>
                    {accountMode === "student"
                      ? "Role akun otomatis menjadi Siswa. NIS/NISN digunakan sebagai email dan password awal."
                      : "Akun Firebase Auth dan profil pengguna akan dibuat bersamaan."}
                  </p>
                </div>
              </div>

              <div
                className={styles.accountModeSwitch}
                role="group"
                aria-label="Jenis akun"
              >
                <button
                  type="button"
                  aria-pressed={accountMode === "student"}
                  disabled={isFormBusy}
                  onClick={() => {
                    setAccountMode("student");
                    setStatus("");
                  }}
                  className={`${styles.accountModeButton} ${
                    accountMode === "student" ? styles.accountModeButtonActive : ""
                  }`}
                >
                  <GraduationCap aria-hidden="true" size={18} />
                  Buat akun siswa
                </button>
                <button
                  type="button"
                  aria-pressed={accountMode === "user"}
                  disabled={isFormBusy}
                  onClick={() => {
                    setAccountMode("user");
                    setStatus("");
                  }}
                  className={`${styles.accountModeButton} ${
                    accountMode === "user" ? styles.accountModeButtonActive : ""
                  }`}
                >
                  <UserPlus aria-hidden="true" size={18} />
                  Buat akun pengguna
                </button>
              </div>

              {accountMode === "student" ? (
                <div className={styles.importTools}>
                  <div className={styles.importActions}>
                    <button
                      type="button"
                      onClick={() => void handleDownloadTemplate()}
                      disabled={isFormBusy}
                      className={styles.secondaryButton}
                    >
                      <Download aria-hidden="true" size={17} />
                      {isDownloadingTemplate
                        ? "Menyiapkan format..."
                        : "Unduh format"}
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      aria-label="Pilih file Excel siswa"
                      className={styles.visuallyHidden}
                      onChange={(event) => void handleImportStudents(event)}
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      disabled={isFormBusy}
                      className={styles.secondaryButton}
                    >
                      <Upload aria-hidden="true" size={17} />
                      {isImporting ? "Mengimpor..." : "Import Excel"}
                    </button>
                  </div>
                  <p className={styles.fieldHint}>
                    Format Excel memuat Nama Lengkap, NIS/NISN, Kelas, dan
                    Jenis Kelamin.
                  </p>
                </div>
              ) : null}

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
                {accountMode === "student" ? (
                  <>
                    <div className={styles.field}>
                      <label htmlFor="studentId">NIS/NISN</label>
                      <input
                        id="studentId"
                        name="studentId"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        minLength={6}
                        pattern="[0-9]+"
                        placeholder="Masukkan NIS atau NISN"
                        required
                        className={styles.input}
                      />
                      <small className={styles.fieldHint}>
                        NIS/NISN minimal 6 angka dan digunakan sebagai password
                          awal. Email akun dibuat dengan format
                          NIS/NISN@siswa.tkj.
                      </small>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="studentClass">Kelas</label>
                      <select
                        id="studentClass"
                        name="studentClass"
                        defaultValue=""
                        required
                        className={styles.input}
                      >
                        <option value="" disabled>
                          Pilih kelas
                        </option>
                        {studentClasses.map((studentClassName) => (
                          <option
                            key={studentClassName}
                            value={studentClassName}
                          >
                            {studentClassName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="gender">Jenis kelamin</label>
                      <select
                        id="gender"
                        name="gender"
                        defaultValue=""
                        required
                        className={styles.input}
                      >
                        <option value="" disabled>
                          Pilih jenis kelamin
                        </option>
                        {studentGenders.map((studentGender) => (
                          <option key={studentGender} value={studentGender}>
                            {studentGender}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <>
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
                          setRole(event.target.value as UserCreationRole)
                        }
                        required
                        className={styles.input}
                      >
                        {userCreationRoles.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={isCreatingAccount}
                  className={styles.submitButton}
                >
                  <UserPlus aria-hidden="true" size={18} />
                  {isImporting
                    ? "Mengimpor akun..."
                    : isCreating
                      ? "Membuat akun..."
                    : accountMode === "student"
                      ? "Buat akun siswa"
                      : "Buat akun pengguna"}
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
            ) : null}

            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>Pengguna Terdaftar</h2>
                  <p>
                    {registeredView === "users"
                      ? "Daftar ini hanya menampilkan akun non-siswa."
                      : "Data siswa tersimpan di Firestore."}
                  </p>
                </div>
              </div>

              <div
                className={styles.listModeSwitch}
                role="group"
                aria-label="Jenis data terdaftar"
              >
                <button
                  type="button"
                  aria-pressed={registeredView === "users"}
                  onClick={() => setRegisteredView("users")}
                  className={`${styles.listModeButton} ${
                    registeredView === "users" ? styles.listModeButtonActive : ""
                  }`}
                >
                  <Users aria-hidden="true" size={17} />
                  Semua pengguna
                </button>
                <button
                  type="button"
                  aria-pressed={registeredView === "students"}
                  onClick={() => setRegisteredView("students")}
                  className={`${styles.listModeButton} ${
                    registeredView === "students" ? styles.listModeButtonActive : ""
                  }`}
                >
                  <GraduationCap aria-hidden="true" size={17} />
                  Siswa
                </button>
              </div>

              {listError ? (
                <p className={styles.listError}>{listError}</p>
              ) : isLoadingUsers ? (
                <p className={styles.empty}>Memuat pengguna...</p>
              ) : registeredView === "students" ? (
                <div className={styles.studentList}>
                  <div className={styles.studentToolbar}>
                    <label className={styles.studentSearch}>
                      <Search aria-hidden="true" size={17} />
                      <input
                        type="search"
                        value={studentSearch}
                        onChange={(event) => setStudentSearch(event.target.value)}
                        placeholder="Cari nama atau NIS/NISN..."
                        aria-label="Cari siswa"
                      />
                    </label>
                    <label className={styles.filterField}>
                      <span>Tingkat</span>
                      <select
                        value={studentLevel}
                        onChange={(event) =>
                          setStudentLevel(
                            event.target.value as StudentLevelFilter,
                          )
                        }
                        aria-label="Filter tingkat"
                        className={styles.filterSelect}
                      >
                        <option value="all">Semua tingkat</option>
                        {studentLevels.map((level) => (
                          <option key={level} value={level}>
                            Kelas {level}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.filterField}>
                      <span>Jenis kelamin</span>
                      <select
                        value={studentGender}
                        onChange={(event) =>
                          setStudentGender(
                            event.target.value as StudentGenderFilter,
                          )
                        }
                        aria-label="Filter jenis kelamin"
                        className={styles.filterSelect}
                      >
                        <option value="all">Semua</option>
                        {studentGenders.map((gender) => (
                          <option key={gender} value={gender}>
                            {gender}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className={styles.exportActions}>
                      <button
                        type="button"
                        onClick={() => void handleExportStudents("excel")}
                        disabled={
                          filteredStudents.length === 0 || exportingFormat !== null
                        }
                        className={styles.exportButton}
                      >
                        <FileSpreadsheet aria-hidden="true" size={16} />
                        {exportingFormat === "excel" ? "Menyiapkan..." : "Excel"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleExportStudents("pdf")}
                        disabled={
                          filteredStudents.length === 0 || exportingFormat !== null
                        }
                        className={styles.exportButton}
                      >
                        <FileText aria-hidden="true" size={16} />
                        {exportingFormat === "pdf" ? "Menyiapkan..." : "PDF"}
                      </button>
                    </div>
                  </div>

                  {studentActionMessage ? (
                    <p
                      className={`${styles.actionStatus} ${
                        studentActionError
                          ? styles.actionStatusError
                          : styles.actionStatusSuccess
                      }`}
                      role="status"
                      aria-live="polite"
                    >
                      {studentActionMessage}
                    </p>
                  ) : null}

                  {filteredStudents.length === 0 ? (
                    <p className={styles.empty}>
                      {studentUsers.length === 0
                        ? "Belum ada akun siswa."
                        : "Tidak ada siswa yang cocok dengan pencarian atau filter."}
                    </p>
                  ) : (
                    <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>Nama</th>
                            <th>NIS/NISN</th>
                            <th>Kelas</th>
                            <th>Jenis Kelamin</th>
                            <th>Email</th>
                            <th>Dibuat</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredStudents.map((student) => (
                            <tr key={student.uid}>
                              <td>
                                <span className={styles.userName}>
                                  {student.name}
                                </span>
                              </td>
                              <td>{student.studentId || "-"}</td>
                              <td>{student.className || "-"}</td>
                              <td>{student.gender || "-"}</td>
                              <td>
                                <span className={styles.userEmail}>
                                  {student.email || "-"}
                                </span>
                              </td>
                              <td>
                                {student.createdAt
                                  ? student.createdAt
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
                  <p className={styles.resultCount}>
                    Menampilkan {filteredStudents.length} dari{" "}
                    {studentUsers.length} siswa. Ekspor mengikuti pencarian dan
                    filter aktif.
                  </p>
                </div>
              ) : nonStudentUsers.length === 0 ? (
                <p className={styles.empty}>
                  Belum ada akun pengguna non-siswa.
                </p>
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
                      {nonStudentUsers.map((user) => (
                        <tr key={user.uid}>
                          <td>
                            <div className={styles.userCell}>
                              <span className={styles.userName}>{user.name}</span>
                              {canManageUsers ? (
                                <div className={styles.userActions}>
                                  <button
                                    type="button"
                                    className={styles.userActionButton}
                                    onClick={() => openEditUser(user)}
                                    aria-label={`Edit ${user.name}`}
                                  >
                                    <Pencil aria-hidden="true" size={14} />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className={`${styles.userActionButton} ${styles.userDeleteButton}`}
                                    onClick={() => void handleDeleteUser(user)}
                                    disabled={
                                      deletingUserUid !== null ||
                                      user.uid === auth.currentUser?.uid
                                    }
                                    title={
                                      user.uid === auth.currentUser?.uid
                                        ? "Akun yang sedang digunakan tidak dapat dihapus."
                                        : "Hapus akun"
                                    }
                                    aria-label={`Hapus ${user.name}`}
                                  >
                                    <Trash2 aria-hidden="true" size={14} />
                                    Hapus
                                  </button>
                                </div>
                              ) : null}
                            </div>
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
      {editingUser ? (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSavingUser) {
              setEditingUser(null);
            }
          }}
        >
          <section
            className={styles.userEditModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-user-title"
          >
            <div className={styles.modalHeading}>
              <div>
                <p className={shell.sectionEyebrow}>PENGATURAN AKUN</p>
                <h2 id="edit-user-title">Edit pengguna</h2>
              </div>
              <button
                type="button"
                className={styles.modalCloseButton}
                aria-label="Tutup formulir edit"
                disabled={isSavingUser}
                onClick={() => setEditingUser(null)}
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <form className={styles.userEditForm} onSubmit={handleEditUser}>
              <label className={styles.field}>
                <span>Nama lengkap</span>
                <input
                  className={styles.input}
                  type="text"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  maxLength={120}
                  required
                />
              </label>
              <label className={styles.field}>
                <span>Email</span>
                <input
                  className={styles.input}
                  type="email"
                  value={editEmail}
                  onChange={(event) => setEditEmail(event.target.value)}
                  maxLength={254}
                  required
                />
              </label>
              <label className={styles.field}>
                <span>Role pengguna</span>
                <select
                  className={styles.input}
                  value={editRole}
                  onChange={(event) =>
                    setEditRole(event.target.value as UserCreationRole)
                  }
                  disabled={editingUser.uid === auth.currentUser?.uid}
                >
                  {userCreationRoles.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                {editingUser.uid === auth.currentUser?.uid ? (
                  <small className={styles.fieldHint}>
                    Role akun yang sedang digunakan tidak dapat diubah.
                  </small>
                ) : null}
              </label>
              {status && statusKind === "error" ? (
                <p className={`${styles.status} ${styles.statusError}`} role="alert">
                  <AlertCircle aria-hidden="true" size={18} />
                  <span>{status}</span>
                </p>
              ) : null}
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={isSavingUser}
                  onClick={() => setEditingUser(null)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={isSavingUser}
                >
                  {isSavingUser ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}
