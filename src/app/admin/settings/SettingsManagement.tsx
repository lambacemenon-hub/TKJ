"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import {
  Award,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Database,
  FilePenLine,
  LayoutDashboard,
  LogOut,
  Menu,
  Save,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  deleteAdminDrivePhoto,
  getDrivePhotoErrorMessage,
  isDriveStatus,
  requestDriveApi,
  uploadAdminDrivePhoto,
  type DriveStatus,
} from "@/lib/adminDrive";
import {
  canAccessAdminWorkspace,
  canManageAdminContent,
  getAccountRole,
  type UserRole,
} from "@/lib/userRoles";
import { getProfilePhotoSrc } from "@/lib/profileContent";
import type { PklLetterhead } from "@/lib/pkl";
import { AdminAccountMenu } from "../AdminAccountMenu";
import shell from "../AdminDashboard.module.css";
import styles from "./SettingsManagement.module.css";

type LetterheadField = keyof PklLetterhead;
type StatusKind = "success" | "error" | "info";

const emptyLetterhead: PklLetterhead = {
  provinceLogo: null,
  departmentLogo: null,
  schoolLogo: null,
};
const allowedLogoTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxLogoSizeBytes = 5 * 1024 * 1024;
const letterheadFields: { field: LetterheadField; label: string }[] = [
  { field: "provinceLogo", label: "Logo kop kiri — Provinsi" },
  { field: "schoolLogo", label: "Logo kop kanan — Sekolah" },
  { field: "departmentLogo", label: "Logo jurusan — dekat logo sekolah" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readLetterhead(value: unknown): PklLetterhead | null {
  if (!isRecord(value)) {
    return null;
  }

  const readLogo = (candidate: unknown) => {
    if (candidate === null || candidate === undefined) {
      return null;
    }
    if (
      isRecord(candidate) &&
      typeof candidate.src === "string" &&
      typeof candidate.driveFileId === "string"
    ) {
      return { src: candidate.src, driveFileId: candidate.driveFileId };
    }
    return undefined;
  };

  const provinceLogo = readLogo(value.provinceLogo);
  const departmentLogo = readLogo(value.departmentLogo);
  const schoolLogo = readLogo(value.schoolLogo);
  if (
    provinceLogo === undefined ||
    departmentLogo === undefined ||
    schoolLogo === undefined
  ) {
    return null;
  }

  return { provinceLogo, departmentLogo, schoolLogo };
}

export function SettingsManagement() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [accountRole, setAccountRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [letterheadLoadError, setLetterheadLoadError] = useState(false);
  const [letterhead, setLetterhead] = useState<PklLetterhead>(emptyLetterhead);
  const [uploadingLogo, setUploadingLogo] = useState<LetterheadField | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<StatusKind>("info");
  const [driveStatus, setDriveStatus] = useState<DriveStatus>({
    connected: false,
    accountEmail: null,
  });
  const [isDriveStatusLoading, setIsDriveStatusLoading] = useState(true);
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const managedFileIds = useRef(new Set<string>());
  const canEditContent = canManageAdminContent(accountRole);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      const role = await getAccountRole(user);
      if (!active) {
        return;
      }
      if (canAccessAdminWorkspace(role)) {
        setAccountRole(role);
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

  useEffect(() => {
    if (!isAuthorized) {
      return;
    }

    let active = true;
    const loadLetterhead = async () => {
      try {
        const snapshot = await getDoc(doc(db, "profilePage", "letterhead"));
        if (!active) {
          return;
        }

        if (snapshot.exists()) {
          const logos = readLetterhead(snapshot.data().logos);
          if (!logos) {
            throw new Error("Format data logo kop sekolah tidak valid.");
          }
          setLetterhead(logos);
          managedFileIds.current = new Set(
            Object.values(logos).flatMap((logo) =>
              logo ? [logo.driveFileId] : [],
            ),
          );
        }
      } catch (error) {
        if (active) {
          setLetterheadLoadError(true);
          setStatusKind("error");
          setStatus(
            error instanceof Error
              ? error.message
              : "Pengaturan logo kop gagal dimuat.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadLetterhead();
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized) {
      return;
    }

    let active = true;
    const loadDriveStatus = async () => {
      const url = new URL(window.location.href);
      const setupResult = url.searchParams.get("driveSetup");
      if (setupResult) {
        url.searchParams.delete("driveSetup");
        window.history.replaceState(window.history.state, "", url.toString());
      }

      try {
        const result = await requestDriveApi("/api/admin/drive/status", {
          cache: "no-store",
        });
        if (!isDriveStatus(result)) {
          throw new Error("Status Google Drive dari server tidak valid.");
        }
        if (active) {
          setDriveStatus(result);
        }
      } catch (error) {
        if (active) {
          setDriveStatus({ connected: false, accountEmail: null });
          setStatusKind("error");
          setStatus(getDrivePhotoErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsDriveStatusLoading(false);
        }
      }

      if (!active) {
        return;
      }
      if (setupResult === "connected") {
        setStatusKind("success");
        setStatus("Akun Google resmi sekolah berhasil dikunci untuk semua admin.");
      } else if (setupResult === "already") {
        setStatusKind("info");
        setStatus("Google Drive sudah dikonfigurasi dan tidak diganti.");
      } else if (setupResult === "error") {
        setStatusKind("error");
        setStatus(
          "Setup awal Google Drive gagal. Periksa konfigurasi OAuth dan coba lagi.",
        );
      }
    };

    void loadDriveStatus();
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      setStatusKind("error");
      setStatus("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  const connectGoogleDrive = async () => {
    if (!canEditContent) {
      setStatusKind("error");
      setStatus("Hanya Admin atau Kepala Program yang dapat mengubah pengaturan.");
      return;
    }
    setIsConnectingDrive(true);
    setStatus("");
    try {
      const result = await requestDriveApi("/api/admin/drive/setup", {
        method: "POST",
      });
      if (!isRecord(result) || typeof result.authorizationUrl !== "string") {
        throw new Error("Server tidak memberikan alamat setup Google Drive.");
      }
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      setStatusKind("error");
      setStatus(getDrivePhotoErrorMessage(error));
    } finally {
      setIsConnectingDrive(false);
    }
  };

  const uploadLogo = async (
    field: LetterheadField,
    file: File | undefined,
  ) => {
    if (!file) {
      return;
    }
    if (!canEditContent) {
      setStatusKind("error");
      setStatus("Hanya Admin atau Kepala Program yang dapat mengubah pengaturan.");
      return;
    }
    if (!allowedLogoTypes.has(file.type)) {
      setStatusKind("error");
      setStatus("Logo harus berupa berkas JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > maxLogoSizeBytes) {
      setStatusKind("error");
      setStatus("Ukuran setiap logo maksimal 5 MB.");
      return;
    }
    if (!driveStatus.connected) {
      setStatusKind("error");
      setStatus("Hubungkan Google Drive sekolah sebelum mengunggah logo.");
      return;
    }

    setUploadingLogo(field);
    setStatus("");
    try {
      const uploadedLogo = await uploadAdminDrivePhoto(file);
      managedFileIds.current.add(uploadedLogo.fileId);
      const currentLogo = letterhead[field];
      if (currentLogo) {
        managedFileIds.current.add(currentLogo.driveFileId);
      }
      setLetterhead((current) => ({
        ...current,
        [field]: {
          src: uploadedLogo.src,
          driveFileId: uploadedLogo.fileId,
        },
      }));
      setStatusKind("info");
      setStatus("Logo berhasil diunggah. Simpan perubahan untuk menerapkannya.");
    } catch (error) {
      setStatusKind("error");
      setStatus(getDrivePhotoErrorMessage(error));
    } finally {
      setUploadingLogo(null);
    }
  };

  const saveSettings = async () => {
    if (!canEditContent) {
      setStatusKind("error");
      setStatus("Hanya Admin atau Kepala Program yang dapat mengubah pengaturan.");
      return;
    }
    setIsSaving(true);
    setStatus("");
    try {
      await setDoc(doc(db, "profilePage", "letterhead"), {
        logos: letterhead,
        updatedAt: serverTimestamp(),
      });

      const savedFileIds = new Set(
        Object.values(letterhead).flatMap((logo) =>
          logo ? [logo.driveFileId] : [],
        ),
      );
      const obsoleteFileIds = Array.from(managedFileIds.current).filter(
        (fileId) => !savedFileIds.has(fileId),
      );
      let failedDeletions = 0;
      if (obsoleteFileIds.length > 0) {
        if (!driveStatus.connected) {
          failedDeletions = obsoleteFileIds.length;
        } else {
          const results = await Promise.allSettled(
            obsoleteFileIds.map((fileId) => deleteAdminDrivePhoto(fileId)),
          );
          results.forEach((result, index) => {
            if (result.status === "rejected") {
              failedDeletions += 1;
              console.error(
                `Gagal menghapus logo kop Google Drive ${obsoleteFileIds[index]}:`,
                result.reason,
              );
            }
          });
        }
      }

      managedFileIds.current = savedFileIds;
      setStatusKind(failedDeletions > 0 ? "info" : "success");
      setStatus(
        failedDeletions > 0
          ? "Pengaturan tersimpan, tetapi sebagian berkas logo lama gagal dihapus dari Google Drive."
          : "Pengaturan logo kop berhasil disimpan.",
      );
    } catch (error) {
      setStatusKind("error");
      setStatus(getDrivePhotoErrorMessage(error));
    } finally {
      setIsSaving(false);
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
          {canAccessAdminWorkspace(accountRole) ? (
            <Link href="/admin/users" className={shell.navigationItem}>
              <Users aria-hidden="true" size={19} />
              <span>Pengguna</span>
            </Link>
          ) : null}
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
              <h1 className={shell.pageTitle}>Pengaturan</h1>
            </div>
          </div>
          <div className={shell.topbarActions}>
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
              <p className={shell.sectionEyebrow}>Konfigurasi Admin</p>
              <h2>Pengaturan Kop Sekolah</h2>
            </div>
          </section>

          {!canEditContent ? (
            <p className={styles.fieldHint} role="status">
              Mode baca: hanya Admin dan Kepala Program yang dapat mengubah
              pengaturan.
            </p>
          ) : null}

          {status ? (
            <p className={styles.status} data-kind={statusKind} role="status">
              {status}
            </p>
          ) : null}

          <fieldset
            disabled={!canEditContent}
            className={styles.readOnlyFieldset}
          >
          <div className={styles.form}>
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <h2>Logo Kop Sekolah</h2>
                <p>
                  Unggah logo provinsi di kiri, logo sekolah di kanan, dan logo
                  jurusan kecil di samping logo sekolah. Logo ini dipakai pada
                  PDF daftar siswa PKL.
                </p>
              </div>
              {isLoading ? (
                <p className={styles.fieldHint}>Memuat pengaturan logo...</p>
              ) : (
                <>
                  <div className={styles.letterheadGrid}>
                    {letterheadFields.map(({ field, label }) => {
                      const logo = letterhead[field];
                      return (
                        <div className={styles.subCard} key={field}>
                          <h3>{label}</h3>
                          {logo ? (
                            <Image
                              src={getProfilePhotoSrc(
                                logo.src,
                                logo.driveFileId,
                              )}
                              alt={label}
                              width={100}
                              height={90}
                              unoptimized
                              className={styles.letterheadPreview}
                            />
                          ) : (
                            <div className={styles.letterheadEmpty}>
                              Logo belum diunggah
                            </div>
                          )}
                          <label className={styles.letterheadUpload}>
                            <Upload aria-hidden="true" size={16} />
                            {uploadingLogo === field
                              ? "Mengunggah..."
                              : "Pilih gambar"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={
                                uploadingLogo !== null ||
                                isSaving ||
                                isDriveStatusLoading ||
                                letterheadLoadError ||
                                !driveStatus.connected
                              }
                              onChange={(event) => {
                                void uploadLogo(
                                  field,
                                  event.currentTarget.files?.[0],
                                );
                                event.currentTarget.value = "";
                              }}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className={styles.submitButton}
                    disabled={
                      isLoading ||
                      letterheadLoadError ||
                      isSaving ||
                      uploadingLogo !== null
                    }
                    onClick={() => void saveSettings()}
                  >
                    <Save aria-hidden="true" size={17} />
                    {isSaving ? "Menyimpan..." : "Simpan pengaturan"}
                  </button>
                </>
              )}
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <h2>Penyimpanan Foto Google Drive</h2>
                <p>
                  Hubungkan akun Google resmi sekolah satu kali. Setelah
                  terkunci, semua admin dapat mengunggah tanpa memilih akun
                  Google setiap kali.
                </p>
              </div>
              {isDriveStatusLoading ? (
                <p className={styles.fieldHint}>
                  Memeriksa koneksi Google Drive...
                </p>
              ) : driveStatus.connected ? (
                <p className={styles.fieldHint} role="status">
                  Terhubung ke akun sekolah{" "}
                  <strong>{driveStatus.accountEmail}</strong>. Logo yang
                  diunggah dapat dilihat publik.
                </p>
              ) : (
                <>
                  <p className={styles.fieldHint}>
                    Hubungkan akun Google resmi sekolah untuk mengaktifkan
                    unggahan logo.
                  </p>
                  <button
                    type="button"
                    onClick={() => void connectGoogleDrive()}
                    disabled={isConnectingDrive}
                    className={styles.addButton}
                  >
                    {isConnectingDrive
                      ? "Menyiapkan koneksi..."
                      : "Kunci akun Google resmi sekolah"}
                  </button>
                </>
              )}
            </section>
          </div>
          </fieldset>
        </div>
      </main>
    </div>
  );
}
