"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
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
  Save,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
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
import { AdminAccountMenu } from "../AdminAccountMenu";
import { getProfilePhotoSrc, isProfilePageData } from "@/lib/profileContent";
import { siteData } from "@/data/site";
import type {
  ProfilePageData,
  ProfilePageFacility,
  ProfilePageTeamMember,
} from "@/types";
import shell from "../AdminDashboard.module.css";
import styles from "./ProfileManagement.module.css";

type StatusKind = "success" | "error" | "info";

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const allowedPhotoTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function toLines(items: string[]) {
  return items.join("\n");
}

function fromLines(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ProfileManagement() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [accountRole, setAccountRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<ProfilePageData>(siteData.profilePage);
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<StatusKind>("info");
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [driveStatus, setDriveStatus] = useState<DriveStatus>({
    connected: false,
    accountEmail: null,
  });
  const managedDriveFileIds = useRef(new Set<string>());
  const isDriveConnected = driveStatus.connected;
  const canEditContent = canManageAdminContent(accountRole);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      setStatusKind("error");
      setStatus("Gagal keluar. Periksa koneksi dan coba kembali.");
    }
  };

  const updateFacilityPhotos = (
    index: number,
    urls: string[],
    alts: string[],
  ) => {
    setForm((current) => ({
      ...current,
      facilities: {
        ...current.facilities,
        labs: current.facilities.labs.map((lab, labIndex) =>
          labIndex === index
            ? {
                ...lab,
                photos: urls.map((src, photoIndex) => {
                  const previousPhoto = lab.photos[photoIndex];
                  return {
                    src,
                    alt:
                      alts[photoIndex]?.trim() ||
                      `Foto ruangan ${lab.name || index + 1}`,
                    ...(previousPhoto?.src === src &&
                    previousPhoto.storagePath
                      ? { storagePath: previousPhoto.storagePath }
                      : {}),
                    ...(previousPhoto?.src === src &&
                    previousPhoto.driveFileId
                      ? { driveFileId: previousPhoto.driveFileId }
                      : {}),
                  };
                }),
              }
            : lab,
        ),
      },
    }));
  };

  const removeFacilityPhoto = (labIndex: number, photoIndex: number) => {
    setForm((current) => ({
      ...current,
      facilities: {
        ...current.facilities,
        labs: current.facilities.labs.map((lab, index) =>
          index === labIndex
            ? {
                ...lab,
                photos: lab.photos.filter((_, index) => index !== photoIndex),
              }
            : lab,
        ),
      },
    }));
  };

  const handleFacilityPhotoUpload = async (
    labIndex: number,
    files: FileList | null,
  ) => {
    const selectedFiles = Array.from(files ?? []);
    if (selectedFiles.length === 0) {
      return;
    }

    const invalidFile = selectedFiles.find(
      (file) =>
        !allowedPhotoTypes.has(file.type) || file.size > MAX_PHOTO_SIZE_BYTES,
    );
    if (invalidFile) {
      setStatusKind("error");
      setStatus(
        "Pilih foto berformat JPG, PNG, atau WebP dengan ukuran maksimal 5 MB per file.",
      );
      return;
    }

    if (!isDriveConnected) {
      setStatusKind("error");
      setStatus(
        "Selesaikan setup akun Google sekolah terlebih dahulu sebelum mengunggah foto.",
      );
      return;
    }

    setStatus("");
    setIsUploadingPhotos(true);
    const uploadedPhotos: ProfilePageFacility["photos"] = [];
    let failedUploads = 0;
    let firstUploadError = "";

    try {
      const lab = form.facilities.labs[labIndex];

      for (const file of selectedFiles) {
        try {
          const uploadedPhoto = await uploadAdminDrivePhoto(file);
          managedDriveFileIds.current.add(uploadedPhoto.fileId);
          uploadedPhotos.push({
            src: uploadedPhoto.src,
            alt: `Foto ruangan ${lab?.name || labIndex + 1}`,
            driveFileId: uploadedPhoto.fileId,
          });
        } catch (error) {
          console.warn(`Gagal mengunggah foto ${file.name}:`, error);
          if (!firstUploadError) {
            firstUploadError = getDrivePhotoErrorMessage(error);
          }
          failedUploads += 1;
        }
      }

      if (uploadedPhotos.length > 0) {
        setForm((current) => ({
          ...current,
          facilities: {
            ...current.facilities,
            labs: current.facilities.labs.map((currentLab, index) =>
              index === labIndex
                ? {
                    ...currentLab,
                    photos: [...currentLab.photos, ...uploadedPhotos],
                  }
                : currentLab,
            ),
          },
        }));
      }

      if (failedUploads > 0) {
        setStatusKind("error");
        setStatus(
          `${uploadedPhotos.length} foto berhasil ditambahkan; ${failedUploads} foto gagal diunggah. ${firstUploadError}`,
        );
      } else {
        setStatusKind("info");
        setStatus(
          `${uploadedPhotos.length} foto ditambahkan. Simpan konten profil untuk menerbitkannya.`,
        );
      }
    } catch (error) {
      console.warn("Gagal memulai unggahan foto:", error);
      setStatusKind("error");
      setStatus(getDrivePhotoErrorMessage(error));
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const handleTeamPhotoUpload = async (
    memberIndex: number,
    file: File | undefined,
  ) => {
    if (!file) {
      return;
    }

    if (
      !allowedPhotoTypes.has(file.type) ||
      file.size > MAX_PHOTO_SIZE_BYTES
    ) {
      setStatusKind("error");
      setStatus(
        "Pilih foto berformat JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.",
      );
      return;
    }

    if (!isDriveConnected) {
      setStatusKind("error");
      setStatus(
        "Selesaikan setup akun Google sekolah terlebih dahulu sebelum mengunggah foto.",
      );
      return;
    }

    setStatus("");
    setIsUploadingPhotos(true);

    try {
      const uploadedPhoto = await uploadAdminDrivePhoto(file);
      managedDriveFileIds.current.add(uploadedPhoto.fileId);

      setForm((current) => ({
        ...current,
        team: {
          ...current.team,
          members: current.team.members.map((member, index) =>
            index === memberIndex
              ? {
                  ...member,
                  photoSrc: uploadedPhoto.src,
                  photoDriveFileId: uploadedPhoto.fileId,
                  photoAlt: member.name.trim()
                    ? `Foto ${member.name.trim()}`
                    : "Foto anggota tim pengajar",
                }
              : member,
          ),
        },
      }));
      setStatusKind("info");
      setStatus(
        "Foto anggota berhasil diunggah. Simpan konten profil untuk menerbitkannya.",
      );
    } catch (error) {
      console.warn("Gagal mengunggah foto anggota tim:", error);
      setStatusKind("error");
      setStatus(getDrivePhotoErrorMessage(error));
    } finally {
      setIsUploadingPhotos(false);
    }
  };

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
    const loadDriveStatus = async () => {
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
          setStatus(
            `Status Google Drive gagal dimuat: ${getDrivePhotoErrorMessage(error)}`,
          );
        }
      }
    };

    void loadDriveStatus();
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized) {
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const snapshot = await getDoc(doc(db, "profilePage", "content"));
        if (!active) {
          return;
        }

        if (snapshot.exists()) {
          const data = snapshot.data();
          if (isProfilePageData(data)) {
            setForm(data);
            managedDriveFileIds.current = new Set(
              [
                ...data.facilities.labs.flatMap((lab) =>
                  lab.photos.flatMap((photo) =>
                    photo.driveFileId ? [photo.driveFileId] : [],
                  ),
                ),
                ...data.team.members.flatMap((member) =>
                  member.photoDriveFileId ? [member.photoDriveFileId] : [],
                ),
              ],
            );
          } else {
            setStatusKind("error");
            setStatus(
              "Format konten profil di Firestore tidak valid. Data bawaan digunakan.",
            );
          }
        }
      } catch (error) {
        if (active) {
          console.error("Gagal memuat konten profil:", error);
          setStatusKind("error");
          setStatus(
            "Konten profil gagal dimuat. Data bawaan digunakan untuk pengisian.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  const updateHero = (
    field: keyof ProfilePageData["hero"],
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      hero: { ...current.hero, [field]: value },
    }));
  };

  const updateVisionMission = (
    field: keyof ProfilePageData["visionMission"],
    value: string | string[],
  ) => {
    setForm((current) => ({
      ...current,
      visionMission: {
        ...current.visionMission,
        [field]: value,
      },
    }));
  };

  const updateLearningLevel = (
    index: number,
    field: "level" | "title" | "description" | "items",
    value: string | string[],
  ) => {
    setForm((current) => ({
      ...current,
      learningMap: {
        ...current.learningMap,
        levels: current.learningMap.levels.map((level, levelIndex) =>
          levelIndex === index ? { ...level, [field]: value } : level,
        ),
      },
    }));
  };

  const updateFacility = (
    index: number,
    field: keyof ProfilePageFacility,
    value: string | string[],
  ) => {
    setForm((current) => ({
      ...current,
      facilities: {
        ...current.facilities,
        labs: current.facilities.labs.map((lab, labIndex) =>
          labIndex === index ? { ...lab, [field]: value } : lab,
        ),
      },
    }));
  };

  const addFacility = () => {
    setForm((current) => ({
      ...current,
      facilities: {
        ...current.facilities,
        labs: [
          ...current.facilities.labs,
          {
            name: "",
            description: "",
            tools: [],
            icon: "Network",
            photos: [
              {
                src: "/gallery-1.jpg",
                alt: "Foto ruangan praktik TKJ",
              },
            ],
          },
        ],
      },
    }));
  };

  const removeFacility = (index: number) => {
    setForm((current) => ({
      ...current,
      facilities: {
        ...current.facilities,
        labs: current.facilities.labs.filter(
          (_, labIndex) => labIndex !== index,
        ),
      },
    }));
  };

  const updateTeamMember = (
    index: number,
    field: keyof ProfilePageTeamMember,
    value: string | string[],
  ) => {
    setForm((current) => ({
      ...current,
      team: {
        ...current.team,
        members: current.team.members.map((member, memberIndex) =>
          memberIndex === index
            ? {
                ...member,
                [field]: value,
                ...(field === "name"
                  ? {
                      photoAlt:
                        typeof value === "string" && value.trim()
                          ? `Foto ${value.trim()}`
                          : "Foto anggota tim pengajar",
                    }
                  : {}),
              }
            : member,
        ),
      },
    }));
  };

  const addTeamMember = () => {
    setForm((current) => ({
      ...current,
      team: {
        ...current.team,
        members: [
          ...current.team.members,
          {
            name: "",
            role: "",
            skills: [],
            photoSrc: "/tkj-logo.png",
            photoAlt: "Foto anggota Tim Pengajar dan Pengelola TKJ",
          },
        ],
      },
    }));
  };

  const removeTeamMember = (index: number) => {
    setForm((current) => ({
      ...current,
      team: {
        ...current.team,
        members: current.team.members.filter(
          (_, memberIndex) => memberIndex !== index,
        ),
      },
    }));
  };

  const updateCta = (
    field: keyof ProfilePageData["cta"],
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      cta: { ...current.cta, [field]: value },
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditContent) {
      setStatusKind("error");
      setStatus("Halaman profil hanya dapat diubah oleh Admin atau Kepala Program.");
      return;
    }
    setStatus("");
    setIsSaving(true);

    try {
      await setDoc(doc(db, "profilePage", "content"), {
        ...form,
        updatedAt: serverTimestamp(),
      });

      const savedDriveFileIds = new Set(
        [
          ...form.facilities.labs.flatMap((lab) =>
            lab.photos.flatMap((photo) =>
              photo.driveFileId ? [photo.driveFileId] : [],
            ),
          ),
          ...form.team.members.flatMap((member) =>
            member.photoDriveFileId ? [member.photoDriveFileId] : [],
          ),
        ],
      );
      const obsoleteDriveFileIds = Array.from(
        managedDriveFileIds.current,
      ).filter((fileId) => !savedDriveFileIds.has(fileId));
      let failedDeletions = 0;
      if (obsoleteDriveFileIds.length > 0) {
        if (!isDriveConnected) {
          failedDeletions = obsoleteDriveFileIds.length;
        } else {
          const deletionResults = await Promise.allSettled(
            obsoleteDriveFileIds.map((fileId) =>
              deleteAdminDrivePhoto(fileId),
            ),
          );

          deletionResults.forEach((result, index) => {
            const fileId = obsoleteDriveFileIds[index];
            if (result.status === "fulfilled" && fileId) {
              managedDriveFileIds.current.delete(fileId);
            } else if (result.status === "rejected") {
              failedDeletions += 1;
              console.error(
                `Gagal menghapus foto Google Drive ${fileId}:`,
                result.reason,
              );
            }
          });
        }
      }

      if (failedDeletions > 0) {
        setStatusKind("info");
        setStatus(
          `Konten profil berhasil disimpan, tetapi ${failedDeletions} foto lama tidak dapat dihapus dari Google Drive. Periksa koneksi server lalu simpan ulang.`,
        );
      } else {
        setStatusKind("success");
        setStatus("Konten profil berhasil disimpan.");
      }
    } catch (error) {
      console.error("Gagal menyimpan konten profil:", error);
      setStatusKind("error");
      setStatus(
        "Konten profil gagal disimpan. Periksa izin Firestore dan koneksi.",
      );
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
          <Link
            href="/admin/profile"
            className={`${shell.navigationItem} ${shell.active}`}
          >
            <FilePenLine aria-hidden="true" size={19} />
            <span>Input Profil</span>
            <span className={shell.activeDot} />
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
              <h1 className={shell.pageTitle}>Input Profil</h1>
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
              <p className={shell.sectionEyebrow}>Konten Halaman Profil</p>
              <h2>Kelola isi halaman Profil Jurusan</h2>
            </div>
          </section>

          {!canEditContent ? (
            <p className={styles.fieldHint} role="status">
              Mode baca: hanya Admin dan Kepala Program yang dapat mengubah
              konten halaman.
            </p>
          ) : null}

          {isLoading ? (
            <p className={styles.empty}>Memuat konten profil...</p>
          ) : (
            <form className={styles.form} onSubmit={handleSubmit}>
              <fieldset
                disabled={!canEditContent}
                className={styles.readOnlyFieldset}
              >
              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <h2>Header Profil</h2>
                  <p>Judul dan subjudul pada bagian hero halaman profil.</p>
                </div>
                <div className={styles.sectionGrid}>
                  <div className={styles.field}>
                    <label htmlFor="profile-hero-title">Judul halaman</label>
                    <input
                      id="profile-hero-title"
                      value={form.hero.title}
                      onChange={(event) =>
                        updateHero("title", event.target.value)
                      }
                      required
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="profile-hero-subtitle">Subjudul</label>
                    <textarea
                      id="profile-hero-subtitle"
                      value={form.hero.subtitle}
                      onChange={(event) =>
                        updateHero("subtitle", event.target.value)
                      }
                      required
                      className={`${styles.input} ${styles.textarea}`}
                    />
                  </div>
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <h2>Visi, Misi & Tujuan</h2>
                  <p>Isi teks visi serta daftar misi dan tujuan.</p>
                </div>
                <div className={styles.field}>
                  <label htmlFor="profile-vision">Visi</label>
                  <textarea
                    id="profile-vision"
                    value={form.visionMission.visionText}
                    onChange={(event) =>
                      updateVisionMission("visionText", event.target.value)
                    }
                    required
                    className={`${styles.input} ${styles.textarea}`}
                  />
                </div>
                <div className={styles.sectionGrid}>
                  <div className={styles.field}>
                    <label htmlFor="profile-mission">
                      Misi (satu poin per baris)
                    </label>
                    <textarea
                      id="profile-mission"
                      value={toLines(form.visionMission.missionItems)}
                      onChange={(event) =>
                        updateVisionMission(
                          "missionItems",
                          fromLines(event.target.value),
                        )
                      }
                      required
                      className={`${styles.input} ${styles.textarea}`}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="profile-goals">
                      Tujuan (satu poin per baris)
                    </label>
                    <textarea
                      id="profile-goals"
                      value={toLines(form.visionMission.goalsItems)}
                      onChange={(event) =>
                        updateVisionMission(
                          "goalsItems",
                          fromLines(event.target.value),
                        )
                      }
                      required
                      className={`${styles.input} ${styles.textarea}`}
                    />
                  </div>
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <h2>Peta Pembelajaran</h2>
                  <p>Konten fokus materi untuk Kelas X, XI, dan XII.</p>
                </div>
                <div className={styles.cardGrid}>
                  {form.learningMap.levels.map((level, index) => (
                    <div key={level.level} className={styles.subCard}>
                      <h3>{level.level}</h3>
                      <div className={styles.field}>
                        <label htmlFor={`learning-title-${index}`}>
                          Judul fokus
                        </label>
                        <input
                          id={`learning-title-${index}`}
                          value={level.title}
                          onChange={(event) =>
                            updateLearningLevel(
                              index,
                              "title",
                              event.target.value,
                            )
                          }
                          required
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`learning-description-${index}`}>
                          Deskripsi
                        </label>
                        <textarea
                          id={`learning-description-${index}`}
                          value={level.description}
                          onChange={(event) =>
                            updateLearningLevel(
                              index,
                              "description",
                              event.target.value,
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`learning-items-${index}`}>
                          Materi (satu poin per baris)
                        </label>
                        <textarea
                          id={`learning-items-${index}`}
                          value={toLines(level.items)}
                          onChange={(event) =>
                            updateLearningLevel(
                              index,
                              "items",
                              fromLines(event.target.value),
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <h2>Ruang Praktik</h2>
                  <p>Nama, deskripsi, dan alat utama setiap ruang praktik.</p>
                  <button
                    type="button"
                    onClick={addFacility}
                    className={styles.addButton}
                  >
                    <UserPlus aria-hidden="true" size={18} />
                    Tambah ruangan
                  </button>
                </div>
                <div className={styles.cardGrid}>
                  {form.facilities.labs.map((lab, index) => (
                    <div
                      key={index}
                      className={styles.subCard}
                    >
                      <div className={styles.subCardHeading}>
                        <h3>Ruangan {index + 1}</h3>
                        {form.facilities.labs.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeFacility(index)}
                            disabled={isSaving || isUploadingPhotos}
                            aria-label={`Hapus ruangan ${index + 1}`}
                            className={styles.removeButton}
                          >
                            <Trash2 aria-hidden="true" size={17} />
                            Hapus
                          </button>
                        ) : null}
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`lab-name-${index}`}>Nama lab</label>
                        <input
                          id={`lab-name-${index}`}
                          value={lab.name}
                          onChange={(event) =>
                            updateFacility(index, "name", event.target.value)
                          }
                          required
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`lab-description-${index}`}>
                          Deskripsi
                        </label>
                        <textarea
                          id={`lab-description-${index}`}
                          value={lab.description}
                          onChange={(event) =>
                            updateFacility(
                              index,
                              "description",
                              event.target.value,
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`lab-tools-${index}`}>
                          Alat utama (satu per baris)
                        </label>
                        <textarea
                          id={`lab-tools-${index}`}
                          value={toLines(lab.tools)}
                          onChange={(event) =>
                            updateFacility(
                              index,
                              "tools",
                              fromLines(event.target.value),
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`lab-photo-${index}`}>
                          URL foto ruangan (satu URL per baris)
                        </label>
                        <textarea
                          id={`lab-photo-${index}`}
                          value={toLines(lab.photos.map((photo) => photo.src))}
                          onChange={(event) =>
                            updateFacilityPhotos(
                              index,
                              fromLines(event.target.value),
                              lab.photos.map((photo) => photo.alt),
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`lab-photo-alt-${index}`}>
                          Alt foto (satu teks per baris)
                        </label>
                        <textarea
                          id={`lab-photo-alt-${index}`}
                          value={toLines(lab.photos.map((photo) => photo.alt))}
                          onChange={(event) =>
                            updateFacilityPhotos(
                              index,
                              lab.photos.map((photo) => photo.src),
                              fromLines(event.target.value),
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                      <div className={styles.photoList}>
                        {lab.photos.map((photo, photoIndex) => (
                          <div
                            key={`${photo.storagePath ?? photo.src}-${photoIndex}`}
                            className={styles.photoItem}
                          >
                            <span className={styles.photoLabel}>
                              Foto {photoIndex + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                removeFacilityPhoto(index, photoIndex)
                              }
                              disabled={lab.photos.length <= 1 || isSaving}
                              aria-label={`Hapus foto ${photoIndex + 1} dari ruangan ${index + 1}`}
                              className={styles.removeButton}
                            >
                              <Trash2 aria-hidden="true" size={16} />
                              Hapus foto
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`lab-photo-upload-${index}`}>
                          Unggah foto ruangan
                        </label>
                        <input
                          id={`lab-photo-upload-${index}`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          disabled={
                            !isDriveConnected || isUploadingPhotos || isSaving
                          }
                          onChange={(event) => {
                            void handleFacilityPhotoUpload(
                              index,
                              event.currentTarget.files,
                            );
                            event.currentTarget.value = "";
                          }}
                          className={styles.input}
                        />
                        <small className={styles.fieldHint}>
                          Disarankan 1920 x 1080 px (rasio 16:9). JPG, PNG,
                          atau WebP; maksimal 5 MB per foto.
                          {!isDriveConnected
                            ? " Selesaikan setup akun sekolah untuk mengunggah."
                            : ""}
                          {isUploadingPhotos ? " Mengunggah..." : ""}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <h2>Tim Pengajar & Pengelola</h2>
                  <p>
                    Nama, jabatan, keahlian, dan foto anggota tim pengajar.
                  </p>
                  <button
                    type="button"
                    onClick={addTeamMember}
                    className={styles.addButton}
                  >
                    <UserPlus aria-hidden="true" size={18} />
                    Tambah anggota
                  </button>
                </div>
                <div className={styles.cardGrid}>
                  {form.team.members.map((member, index) => (
                    <div
                      key={index}
                      className={styles.subCard}
                    >
                      <div className={styles.subCardHeading}>
                        <h3>Anggota {index + 1}</h3>
                        {form.team.members.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeTeamMember(index)}
                            disabled={isSaving || isUploadingPhotos}
                            aria-label={`Hapus anggota ${index + 1}`}
                            className={styles.removeButton}
                          >
                            <Trash2 aria-hidden="true" size={17} />
                            Hapus
                          </button>
                        ) : null}
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`member-name-${index}`}>Nama</label>
                        <input
                          id={`member-name-${index}`}
                          value={member.name}
                          onChange={(event) =>
                            updateTeamMember(
                              index,
                              "name",
                              event.target.value,
                            )
                          }
                          required
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`member-role-${index}`}>Jabatan/peran</label>
                        <input
                          id={`member-role-${index}`}
                          value={member.role}
                          onChange={(event) =>
                            updateTeamMember(
                              index,
                              "role",
                              event.target.value,
                            )
                          }
                          required
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor={`member-skills-${index}`}>
                          Keahlian (satu per baris)
                        </label>
                        <textarea
                          id={`member-skills-${index}`}
                          value={toLines(member.skills)}
                          onChange={(event) =>
                            updateTeamMember(
                              index,
                              "skills",
                              fromLines(event.target.value),
                            )
                          }
                          required
                          className={`${styles.input} ${styles.textarea}`}
                        />
                      </div>
                      <div className={styles.memberPhotoField}>
                        <Image
                          src={getProfilePhotoSrc(
                            member.photoSrc,
                            member.photoDriveFileId,
                          )}
                          alt={member.photoAlt}
                          width={88}
                          height={88}
                          unoptimized
                          className={styles.memberPhotoPreview}
                        />
                        <div className={styles.field}>
                          <label htmlFor={`member-photo-upload-${index}`}>
                            Unggah foto anggota
                          </label>
                          <input
                            id={`member-photo-upload-${index}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={
                              !isDriveConnected || isUploadingPhotos || isSaving
                            }
                            onChange={(event) => {
                              void handleTeamPhotoUpload(
                                index,
                                event.currentTarget.files?.[0],
                              );
                              event.currentTarget.value = "";
                            }}
                            className={styles.input}
                          />
                          <small className={styles.fieldHint}>
                            Disarankan 1200 x 900 px (rasio 4:3). JPG, PNG,
                            atau WebP; maksimal 5 MB.
                            {!isDriveConnected
                              ? " Selesaikan setup akun sekolah untuk mengunggah."
                              : ""}
                            {isUploadingPhotos ? " Mengunggah..." : ""}
                          </small>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeading}>
                  <h2>CTA Penutup</h2>
                  <p>Teks ajakan dan tautan tombol bagian penutup.</p>
                </div>
                <div className={styles.sectionGrid}>
                  <div className={styles.field}>
                    <label htmlFor="cta-title">Judul CTA</label>
                    <input
                      id="cta-title"
                      value={form.cta.title}
                      onChange={(event) =>
                        updateCta("title", event.target.value)
                      }
                      required
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="cta-description">Deskripsi CTA</label>
                    <textarea
                      id="cta-description"
                      value={form.cta.description}
                      onChange={(event) =>
                        updateCta("description", event.target.value)
                      }
                      required
                      className={`${styles.input} ${styles.textarea}`}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="cta-explore-href">
                      Tautan Jelajahi Jurusan
                    </label>
                    <input
                      id="cta-explore-href"
                      value={form.cta.exploreHref}
                      onChange={(event) =>
                        updateCta("exploreHref", event.target.value)
                      }
                      required
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="cta-certification-href">
                      Tautan Sertifikasi LSP-P1
                    </label>
                    <input
                      id="cta-certification-href"
                      type="url"
                      value={form.cta.certificationHref}
                      onChange={(event) =>
                        updateCta("certificationHref", event.target.value)
                      }
                      required
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="cta-contact-href">Tautan Kontak/PPDB</label>
                    <input
                      id="cta-contact-href"
                      value={form.cta.contactHref}
                      onChange={(event) =>
                        updateCta("contactHref", event.target.value)
                      }
                      required
                      className={styles.input}
                    />
                  </div>
                </div>
              </section>

              <div className={styles.submitArea}>
                <button
                  type="submit"
                  disabled={isSaving || isUploadingPhotos}
                  className={styles.submitButton}
                >
                  <Save aria-hidden="true" size={18} />
                  {isUploadingPhotos
                    ? "Mengunggah foto..."
                    : isSaving
                      ? "Menyimpan..."
                      : "Simpan konten profil"}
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
              </div>
              </fieldset>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
