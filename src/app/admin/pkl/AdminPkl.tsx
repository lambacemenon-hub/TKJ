"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  AlertCircle,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  Download,
  ArrowDownUp,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  UserRoundPen,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { auth, db } from "@/lib/firebase";
import {
  canManageAdminContent,
  getAccountRole,
  type UserRole,
} from "@/lib/userRoles";
import {
  formatPklDate,
  getPklAverage,
  getPklErrorMessage,
  getPklPredicate,
  localDateKey,
  industryCriteria,
  pklCollections,
  pklPartnerFields,
  readPklDocument,
  schoolCriteria,
  type PklApplication,
  type PklAttendance,
  type PklIndustryGrade,
  type PklJournal,
  type PklLetterhead,
  type PklPartner,
  type PklPlacement,
  type PklSchoolGrade,
} from "@/lib/pkl";
import { getProfilePhotoSrc } from "@/lib/profileContent";
import { downloadPklRosterPdf } from "@/lib/pklRosterPdf";
import styles from "./AdminPkl.module.css";

type AdminTab =
  | "Ringkasan"
  | "Mitra"
  | "Pengajuan"
  | "Monitoring"
  | "Penilaian";

type Notice = { kind: "success" | "error" | "info"; message: string };
type ApplicationSortColumn =
  | "student"
  | "partner"
  | "date"
  | "status"
  | "action";
type ApplicationColumnFilters = {
  student: string;
  partner: string;
  date: string;
  status: string;
  action: string;
};
type PartnerForm = {
  name: string;
  field: string;
  city: string;
  quota: string;
  description: string;
};

const emptyApplicationColumnFilters: ApplicationColumnFilters = {
  student: "",
  partner: "",
  date: "",
  status: "",
  action: "",
};

const staffRoles: UserRole[] = [
  "Admin",
  "Guru",
  "Kepala Program",
  "Kepala Sekolah",
  "Kepala Bengkel",
];

const emptyPartnerForm: PartnerForm = {
  name: "",
  field: "Teknologi",
  city: "",
  quota: "",
  description: "",
};

const adminTabs: { label: AdminTab; icon: typeof LayoutDashboard }[] = [
  { label: "Ringkasan", icon: LayoutDashboard },
  { label: "Mitra", icon: BriefcaseBusiness },
  { label: "Pengajuan", icon: Users },
  { label: "Monitoring", icon: BookOpen },
  { label: "Penilaian", icon: Award },
];

function sortNewest<T extends { createdAt?: { toMillis(): number } }>(
  records: T[],
): T[] {
  return records.sort(
    (a, b) =>
      (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0),
  );
}

function normalizeApplicationStatus(status: string): string {
  return status.trim().toLocaleLowerCase("id");
}

function getIndustryScore(grade: PklIndustryGrade | undefined): number | null {
  return grade
    ? getPklAverage(industryCriteria.map(({ key }) => grade[key]))
    : null;
}

function getSchoolScore(grade: PklSchoolGrade | undefined): number | null {
  return grade
    ? getPklAverage(schoolCriteria.map(({ key }) => grade[key]))
    : null;
}

function isLetterhead(value: unknown): value is PklLetterhead {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return ["provinceLogo", "departmentLogo", "schoolLogo"].every((key) => {
    const logo = record[key];
    return (
      logo === null ||
      (typeof logo === "object" &&
        logo !== null &&
        "src" in logo &&
        typeof logo.src === "string" &&
        "driveFileId" in logo &&
        typeof logo.driveFileId === "string")
    );
  });
}

export function AdminPkl() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [staffName, setStaffName] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("Ringkasan");
  const [partners, setPartners] = useState<PklPartner[]>([]);
  const [applications, setApplications] = useState<PklApplication[]>([]);
  const [placements, setPlacements] = useState<PklPlacement[]>([]);
  const [letterhead, setLetterhead] = useState<PklLetterhead | null>(null);
  const [journals, setJournals] = useState<PklJournal[]>([]);
  const [attendance, setAttendance] = useState<PklAttendance[]>([]);
  const [industryGrades, setIndustryGrades] = useState<PklIndustryGrade[]>([]);
  const [schoolGrades, setSchoolGrades] = useState<PklSchoolGrade[]>([]);
  const [industryDrafts, setIndustryDrafts] = useState<
    Record<string, PklIndustryGrade>
  >({});
  const [schoolDrafts, setSchoolDrafts] = useState<
    Record<string, PklSchoolGrade>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [applicationFilter, setApplicationFilter] = useState("Semua");
  const [applicationColumnFilters, setApplicationColumnFilters] =
    useState<ApplicationColumnFilters>(emptyApplicationColumnFilters);
  const [applicationSort, setApplicationSort] = useState<{
    column: ApplicationSortColumn;
    direction: "asc" | "desc";
  }>({ column: "date", direction: "desc" });
  const [mentorApplication, setMentorApplication] =
    useState<PklApplication | null>(null);
  const [mentorName, setMentorName] = useState("");
  const [isSavingMentor, setIsSavingMentor] = useState(false);
  const [isDownloadingRoster, setIsDownloadingRoster] = useState(false);
  const [partnerSearch, setPartnerSearch] = useState("");
  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PklPartner | null>(null);
  const [partnerForm, setPartnerForm] =
    useState<PartnerForm>(emptyPartnerForm);
  const [assessmentMode, setAssessmentMode] = useState<
    "Industri" | "Sekolah"
  >("Industri");

  const refreshData = useCallback(async () => {
    setError("");
    setIsLoading(true);
    try {
      const [
        partnerSnapshot,
        applicationSnapshot,
        journalSnapshot,
        attendanceSnapshot,
        industrySnapshot,
        schoolSnapshot,
        placementSnapshot,
        letterheadSnapshot,
      ] = await Promise.all([
        getDocs(collection(db, pklCollections.partners)),
        getDocs(collection(db, pklCollections.applications)),
        getDocs(collection(db, pklCollections.journals)),
        getDocs(collection(db, pklCollections.attendance)),
        getDocs(collection(db, pklCollections.industryGrades)),
        getDocs(collection(db, pklCollections.schoolGrades)),
        getDocs(collection(db, pklCollections.placements)),
        getDoc(doc(db, "profilePage", "letterhead")),
      ]);
      setPartners(
        partnerSnapshot.docs
          .map((item) => readPklDocument<PklPartner>(item.id, item.data()))
          .sort((a, b) => a.name.localeCompare(b.name, "id")),
      );
      setApplications(
        sortNewest(
          applicationSnapshot.docs.map((item) =>
            readPklDocument<PklApplication>(item.id, item.data()),
          ),
        ),
      );
      setPlacements(
        placementSnapshot.docs.map((item) =>
          readPklDocument<PklPlacement>(item.id, item.data()),
        ),
      );
      setLetterhead(
        letterheadSnapshot.exists() &&
          isLetterhead(letterheadSnapshot.data().logos)
          ? letterheadSnapshot.data().logos
          : null,
      );
      setJournals(
        sortNewest(
          journalSnapshot.docs.map((item) =>
            readPklDocument<PklJournal>(item.id, item.data()),
          ),
        ),
      );
      setAttendance(
        attendanceSnapshot.docs
          .map((item) =>
            readPklDocument<PklAttendance>(item.id, item.data()),
          )
          .sort((a, b) => b.date.localeCompare(a.date)),
      );
      setIndustryGrades(
        industrySnapshot.docs.map((item) =>
          readPklDocument<PklIndustryGrade>(item.id, item.data()),
        ),
      );
      setSchoolGrades(
        schoolSnapshot.docs.map((item) =>
          readPklDocument<PklSchoolGrade>(item.id, item.data()),
        ),
      );
    } catch (loadError) {
      setError(getPklErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const accountRole = await getAccountRole(user);
        if (!active) return;
        if (!accountRole || !staffRoles.includes(accountRole)) {
          router.replace("/login");
          return;
        }
        setRole(accountRole);
        setStaffName(user.displayName || user.email || "Pembimbing PKL");
        setAuthorized(true);
      } catch {
        if (active) {
          setError("Sesi akun tidak dapat diverifikasi. Silakan masuk kembali.");
          setIsLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && authorized) void refreshData();
    });
    return () => {
      active = false;
    };
  }, [authorized, refreshData]);

  const notify = (kind: Notice["kind"], message: string) => {
    setNotice({ kind, message });
  };

  const canManagePkl = canManageAdminContent(role);
  const pendingApplications = applications.filter(
    (application) => application.status === "Menunggu",
  );
  const activeApplications = applications.filter(
    (application) => application.status === "Disetujui",
  );
  const applicationFilterOptions = [
    { status: "Semua", count: applications.length },
    ...(["Menunggu", "Disetujui", "Ditolak", "Dibatalkan"] as const).map(
      (status) => ({
        status,
        count: applications.filter(
          (application) =>
            normalizeApplicationStatus(application.status) ===
            normalizeApplicationStatus(status),
        ).length,
      }),
    ),
  ];
  const activeStudents = useMemo(() => {
    const students = new Map<string, PklApplication>();
    for (const application of activeApplications) {
      if (!students.has(application.studentUid)) {
        students.set(application.studentUid, application);
      }
    }
    return [...students.values()];
  }, [activeApplications]);
  const pendingJournals = journals.filter(
    (journal) => journal.status === "Menunggu Verifikasi",
  );
  const activePartners = partners.filter(
    (partner) => partner.status === "Aktif",
  );
  const filteredPartners = partners.filter((partner) =>
    `${partner.name} ${partner.city} ${partner.field}`
      .toLowerCase()
      .includes(partnerSearch.trim().toLowerCase()),
  );
  const filteredApplications = useMemo(
    () =>
      applications
        .filter((application) => {
          const studentQuery = applicationColumnFilters.student
            .trim()
            .toLocaleLowerCase("id");
          const partnerQuery = applicationColumnFilters.partner
            .trim()
            .toLocaleLowerCase("id");
          const studentText =
            `${application.studentName} ${application.className} ${application.studentId}`.toLocaleLowerCase(
              "id",
            );
          const applicationDate = application.createdAt
            ? localDateKey(application.createdAt.toDate())
            : "";
          const normalizedStatus = normalizeApplicationStatus(
            application.status,
          );
          const needsReview = normalizedStatus === "menunggu";

          return (
            (normalizeApplicationStatus(applicationFilter) === "semua" ||
              normalizedStatus ===
                normalizeApplicationStatus(applicationFilter)) &&
            (!studentQuery || studentText.includes(studentQuery)) &&
            (!partnerQuery ||
              application.partnerName
                .toLocaleLowerCase("id")
                .includes(partnerQuery)) &&
            (!applicationColumnFilters.date ||
              applicationDate === applicationColumnFilters.date) &&
            (!applicationColumnFilters.status ||
              normalizedStatus ===
                normalizeApplicationStatus(applicationColumnFilters.status)) &&
            (!applicationColumnFilters.action ||
              (applicationColumnFilters.action === "Perlu ditinjau"
                ? needsReview
                : !needsReview))
          );
        })
        .sort((a, b) => {
          const direction = applicationSort.direction === "asc" ? 1 : -1;
          let comparison = 0;
          if (applicationSort.column === "student") {
            comparison = a.studentName.localeCompare(b.studentName, "id");
          } else if (applicationSort.column === "partner") {
            comparison = a.partnerName.localeCompare(b.partnerName, "id");
          } else if (applicationSort.column === "date") {
            comparison =
              (a.createdAt?.toMillis() ?? 0) -
              (b.createdAt?.toMillis() ?? 0);
          } else if (applicationSort.column === "status") {
            comparison = a.status.localeCompare(b.status, "id");
          } else {
            comparison =
              Number(a.status === "Menunggu") -
              Number(b.status === "Menunggu");
          }
          return comparison * direction;
        }),
    [
      applicationColumnFilters,
      applicationFilter,
      applicationSort,
      applications,
    ],
  );
  const approvedApplicationsForPdf = filteredApplications.filter(
    (application) => application.status === "Disetujui",
  );
  const placementByStudent = useMemo(
    () => new Map(placements.map((placement) => [placement.studentUid, placement])),
    [placements],
  );

  const toggleApplicationSort = (column: ApplicationSortColumn) => {
    setApplicationSort((current) => ({
      column,
      direction:
        current.column === column && current.direction === "asc"
          ? "desc"
          : "asc",
    }));
  };

  const downloadApprovedRoster = async () => {
    if (approvedApplicationsForPdf.length === 0) {
      notify("error", "Tidak ada siswa disetujui pada filter saat ini.");
      return;
    }

    setIsDownloadingRoster(true);
    setNotice(null);
    try {
      let missingGenderCount = 0;
      const rows = await Promise.all(
        approvedApplicationsForPdf.map(async (application) => {
          let gender = application.gender?.trim() ?? "";
          if (!gender) {
            try {
              const profile = await getDoc(
                doc(db, "users", application.studentUid),
              );
              const profileGender = profile.data()?.gender;
              gender =
                typeof profileGender === "string" ? profileGender.trim() : "";
            } catch (profileError) {
              console.error(
                `Gagal membaca jenis kelamin siswa ${application.studentUid}:`,
                profileError,
              );
            }
          }
          if (!gender) missingGenderCount += 1;

          return {
            studentName: application.studentName,
            gender: gender || "Belum diisi",
            className: application.className,
            partnerName: application.partnerName,
            schoolMentorName:
              placementByStudent.get(application.studentUid)?.schoolMentorName ||
              "Belum ditentukan",
          };
        }),
      );

      await downloadPklRosterPdf(rows, {
        province: letterhead?.provinceLogo
          ? getProfilePhotoSrc(
              letterhead.provinceLogo.src,
              letterhead.provinceLogo.driveFileId,
            )
          : null,
        school: letterhead?.schoolLogo
          ? getProfilePhotoSrc(
              letterhead.schoolLogo.src,
              letterhead.schoolLogo.driveFileId,
            )
          : null,
      });

      notify(
        missingGenderCount > 0 ? "info" : "success",
        missingGenderCount > 0
          ? `PDF berhasil diunduh sesuai filter. Jenis kelamin belum tersedia untuk ${missingGenderCount} siswa; periksa profil mereka.`
          : "PDF daftar siswa PKL berhasil diunduh sesuai filter.",
      );
    } catch (downloadError) {
      console.error("Gagal mengunduh PDF daftar siswa PKL:", downloadError);
      notify(
        "error",
        downloadError instanceof Error
          ? downloadError.message
          : "PDF daftar siswa PKL gagal dibuat.",
      );
    } finally {
      setIsDownloadingRoster(false);
    }
  };

  const openMentorInput = (application: PklApplication) => {
    if (!canManagePkl) return;
    const placement = placementByStudent.get(application.studentUid);
    if (!placement) {
      notify(
        "error",
        "Data penempatan siswa tidak ditemukan. Muat ulang data sebelum mengisi pembimbing.",
      );
      return;
    }
    setMentorApplication(application);
    setMentorName(placement.schoolMentorName ?? "");
  };

  const saveSchoolMentor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManagePkl) return;
    if (!mentorApplication) return;
    const name = mentorName.trim();
    if (!name) {
      notify("error", "Nama pembimbing sekolah wajib diisi.");
      return;
    }

    setIsSavingMentor(true);
    try {
      await updateDoc(
        doc(db, pklCollections.placements, mentorApplication.studentUid),
        {
          schoolMentorName: name,
          schoolMentorUpdatedAt: serverTimestamp(),
          schoolMentorUpdatedBy: staffName,
        },
      );
      await refreshData();
      setMentorApplication(null);
      notify(
        "success",
        `Pembimbing sekolah untuk ${mentorApplication.studentName} berhasil disimpan.`,
      );
    } catch (saveError) {
      notify("error", getPklErrorMessage(saveError));
    } finally {
      setIsSavingMentor(false);
    }
  };

  const openAddPartner = () => {
    if (!canManagePkl) return;
    setEditingPartner(null);
    setPartnerForm(emptyPartnerForm);
    setShowPartnerForm(true);
  };

  const openEditPartner = (partner: PklPartner) => {
    if (!canManagePkl) return;
    setEditingPartner(partner);
    setPartnerForm({
      name: partner.name,
      field: partner.field,
      city: partner.city,
      quota: String(partner.quota),
      description: partner.description,
    });
    setShowPartnerForm(true);
  };

  const savePartner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManagePkl) return;
    const name = partnerForm.name.trim();
    const city = partnerForm.city.trim();
    const quota = Number(partnerForm.quota);
    if (!name || !city || !Number.isInteger(quota) || quota < 1) {
      notify("error", "Isi nama, kota, dan kuota minimal satu orang.");
      return;
    }
    if (editingPartner && quota < editingPartner.occupied) {
      notify(
        "error",
        `Kuota tidak dapat di bawah jumlah siswa yang sudah diterima (${editingPartner.occupied}).`,
      );
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const partnerData = {
        name,
        field: partnerForm.field,
        city,
        quota,
        description: partnerForm.description.trim(),
        updatedAt: serverTimestamp(),
      };
      if (editingPartner) {
        await updateDoc(
          doc(db, pklCollections.partners, editingPartner.id),
          partnerData,
        );
      } else {
        await addDoc(collection(db, pklCollections.partners), {
          ...partnerData,
          occupied: 0,
          status: "Aktif",
          createdAt: serverTimestamp(),
        });
      }
      await refreshData();
      setShowPartnerForm(false);
      notify(
        "success",
        editingPartner
          ? "Data mitra berhasil diperbarui."
          : "Mitra baru berhasil ditambahkan.",
      );
    } catch (saveError) {
      notify("error", getPklErrorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const togglePartner = async (partner: PklPartner) => {
    if (!canManagePkl) return;
    setBusy(true);
    setNotice(null);
    try {
      await updateDoc(doc(db, pklCollections.partners, partner.id), {
        status: partner.status === "Aktif" ? "Tidak Aktif" : "Aktif",
        updatedAt: serverTimestamp(),
      });
      await refreshData();
      notify(
        "success",
        `${partner.name} ${
          partner.status === "Aktif" ? "dinonaktifkan" : "diaktifkan"
        }.`,
      );
    } catch (updateError) {
      notify("error", getPklErrorMessage(updateError));
    } finally {
      setBusy(false);
    }
  };

  const removePartner = async (partner: PklPartner) => {
    if (!canManagePkl) return;
    if (partner.occupied > 0) {
      notify(
        "error",
        "Mitra dengan siswa yang masih diterima tidak dapat dihapus. Nonaktifkan mitra untuk menghentikan pengajuan baru.",
      );
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const relatedApplications = await getDocs(
        query(
          collection(db, pklCollections.applications),
          where("partnerId", "==", partner.id),
        ),
      );
      if (!relatedApplications.empty) {
        throw new Error(
          "Mitra memiliki riwayat pengajuan. Nonaktifkan mitra agar riwayat tetap tersimpan.",
        );
      }
      await deleteDoc(doc(db, pklCollections.partners, partner.id));
      await refreshData();
      notify("success", "Mitra berhasil dihapus.");
    } catch (deleteError) {
      notify("error", getPklErrorMessage(deleteError));
    } finally {
      setBusy(false);
    }
  };

  const updateApplication = async (
    application: PklApplication,
    nextStatus: "Disetujui" | "Ditolak",
  ) => {
    if (!canManagePkl) return;
    setBusy(true);
    setNotice(null);
    try {
      await runTransaction(db, async (transaction) => {
        const applicationRef = doc(
          db,
          pklCollections.applications,
          application.id,
        );
        const applicationSnapshot = await transaction.get(applicationRef);
        if (!applicationSnapshot.exists()) {
          throw new Error("Pengajuan tidak ditemukan.");
        }
        if (applicationSnapshot.data().status !== "Menunggu") {
          throw new Error("Pengajuan ini sudah ditindaklanjuti.");
        }

        if (nextStatus === "Disetujui") {
          const partnerRef = doc(
            db,
            pklCollections.partners,
            application.partnerId,
          );
          const placementRef = doc(
            db,
            pklCollections.placements,
            application.studentUid,
          );
          const [partnerSnapshot, placementSnapshot] = await Promise.all([
            transaction.get(partnerRef),
            transaction.get(placementRef),
          ]);
          if (!partnerSnapshot.exists()) {
            throw new Error("Mitra tujuan sudah tidak tersedia.");
          }
          if (placementSnapshot.exists()) {
            throw new Error(
              "Siswa sudah memiliki penempatan PKL aktif. Selesaikan penempatan sebelumnya sebelum menyetujui pengajuan lain.",
            );
          }
          const partner = partnerSnapshot.data();
          const occupied = Number(partner.occupied);
          const quota = Number(partner.quota);
          if (partner.status !== "Aktif" || occupied >= quota) {
            throw new Error("Mitra tidak aktif atau kuotanya sudah penuh.");
          }
          transaction.update(partnerRef, {
            occupied: occupied + 1,
            updatedAt: serverTimestamp(),
          });
          transaction.set(placementRef, {
            studentUid: application.studentUid,
            applicationId: application.id,
            partnerId: application.partnerId,
            partnerName: application.partnerName,
            status: "Aktif",
            startedAt: serverTimestamp(),
          });
        }

        transaction.update(applicationRef, {
          status: nextStatus,
          reviewedAt: serverTimestamp(),
          reviewedBy: staffName,
        });
      });
      await refreshData();
      notify(
        "success",
        `Pengajuan ${application.studentName} ${nextStatus.toLowerCase()}.`,
      );
    } catch (reviewError) {
      notify("error", getPklErrorMessage(reviewError));
    } finally {
      setBusy(false);
    }
  };

  const reviewJournal = async (
    journal: PklJournal,
    status: "Terverifikasi" | "Perlu Perbaikan",
  ) => {
    if (!canManagePkl) return;
    setBusy(true);
    setNotice(null);
    try {
      await updateDoc(doc(db, pklCollections.journals, journal.id), {
        status,
        reviewedAt: serverTimestamp(),
        reviewedBy: staffName,
      });
      await refreshData();
      notify(
        "success",
        `Jurnal ${journal.studentName} ${status.toLowerCase()}.`,
      );
    } catch (reviewError) {
      notify("error", getPklErrorMessage(reviewError));
    } finally {
      setBusy(false);
    }
  };

  const studentForGrade = (application: PklApplication) => ({
    studentUid: application.studentUid,
    studentName: application.studentName,
    className: application.className,
    partnerName: application.partnerName,
  });

  const industryDraft = (application: PklApplication): PklIndustryGrade => {
    const base = industryGrades.find(
      (grade) => grade.studentUid === application.studentUid,
    );
    return (
      industryDrafts[application.studentUid] ??
      base ?? {
        id: application.studentUid,
        ...studentForGrade(application),
        assessorName: staffName,
        technicalSkill: 0,
        disciplineResponsibility: 0,
        teamworkCommunication: 0,
        workQuality: 0,
        safetyAndAttitude: 0,
      }
    );
  };

  const schoolDraft = (application: PklApplication): PklSchoolGrade => {
    const base = schoolGrades.find(
      (grade) => grade.studentUid === application.studentUid,
    );
    return (
      schoolDrafts[application.studentUid] ??
      base ?? {
        id: application.studentUid,
        studentUid: application.studentUid,
        studentName: application.studentName,
        className: application.className,
        assessorName: staffName,
        attendanceAndJournal: 0,
        reportCompleteness: 0,
        attitudeAndEthics: 0,
        guidanceAndPresentation: 0,
      }
    );
  };

  const saveIndustryGrade = async (application: PklApplication) => {
    if (!canManagePkl) return;
    const grade = industryDraft(application);
    const scores = industryCriteria.map(({ key }) => grade[key]);
    if (scores.some((score) => !Number.isInteger(score) || score < 0 || score > 100)) {
      notify("error", "Semua nilai industri harus berupa bilangan 0–100.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await setDoc(doc(db, pklCollections.industryGrades, application.studentUid), {
        ...grade,
        updatedAt: serverTimestamp(),
      });
      await refreshData();
      setIndustryDrafts((current) => {
        const next = { ...current };
        delete next[application.studentUid];
        return next;
      });
      notify("success", `Nilai sertifikat ${application.studentName} tersimpan.`);
    } catch (saveError) {
      notify("error", getPklErrorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const saveSchoolGrade = async (application: PklApplication) => {
    if (!canManagePkl) return;
    const grade = schoolDraft(application);
    const scores = schoolCriteria.map(({ key }) => grade[key]);
    if (scores.some((score) => !Number.isInteger(score) || score < 0 || score > 100)) {
      notify("error", "Semua nilai sekolah harus berupa bilangan 0–100.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await setDoc(doc(db, pklCollections.schoolGrades, application.studentUid), {
        ...grade,
        updatedAt: serverTimestamp(),
      });
      await refreshData();
      setSchoolDrafts((current) => {
        const next = { ...current };
        delete next[application.studentUid];
        return next;
      });
      notify("success", `Nilai rapor ${application.studentName} tersimpan.`);
    } catch (saveError) {
      notify("error", getPklErrorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const updateIndustryDraft = (
    application: PklApplication,
    key: keyof Omit<
      PklIndustryGrade,
      | "id"
      | "studentUid"
      | "studentName"
      | "className"
      | "partnerName"
      | "updatedAt"
    >,
    value: string,
  ) => {
    const parsedValue = value === "" ? 0 : Number(value);
    if (!Number.isInteger(parsedValue) || parsedValue < 0 || parsedValue > 100) {
      return;
    }
    setIndustryDrafts((current) => ({
      ...current,
      [application.studentUid]: {
        ...industryDraft(application),
        ...studentForGrade(application),
        [key]: parsedValue,
      },
    }));
  };

  const updateSchoolDraft = (
    application: PklApplication,
    key: keyof Omit<
      PklSchoolGrade,
      "id" | "studentUid" | "studentName" | "className" | "updatedAt"
    >,
    value: string,
  ) => {
    const parsedValue = value === "" ? 0 : Number(value);
    if (!Number.isInteger(parsedValue) || parsedValue < 0 || parsedValue > 100) {
      return;
    }
    setSchoolDrafts((current) => ({
      ...current,
      [application.studentUid]: {
        ...schoolDraft(application),
        ...studentForGrade(application),
        [key]: parsedValue,
      },
    }));
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch {
      notify("error", "Gagal keluar. Periksa koneksi lalu coba kembali.");
    }
  };

  if (!authorized) {
    return (
      <div className={styles.loading}>
        <span className={styles.spinner} />
        {error || "Memeriksa akses pengelola PKL..."}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <aside className={styles.sidebar}>
        <Link href="/admin" className={styles.brand}>
          <Image
            src="/tkj-logo.png"
            alt=""
            width={42}
            height={42}
            className={styles.logo}
            priority
          />
          <span>
            <strong>TKJ SMKN 2</strong>
            <small>Manajemen PKL</small>
          </span>
        </Link>
        <p className={styles.navLabel}>PENGELOLAAN</p>
        <nav className={styles.navigation} aria-label="Menu manajemen PKL">
          {adminTabs.map(({ label, icon: Icon }) => (
            <button
              type="button"
              key={label}
              aria-current={activeTab === label ? "page" : undefined}
              className={activeTab === label ? styles.navActive : ""}
              onClick={() => {
                setActiveTab(label);
                setNotice(null);
              }}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{label}</span>
              {label === "Pengajuan" && pendingApplications.length > 0 ? (
                <b>{pendingApplications.length}</b>
              ) : null}
            </button>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <Link href={role === "Guru" ? "/admin/inventory" : "/admin"}>
            <ChevronLeft aria-hidden="true" size={17} />
            Kembali ke admin
          </Link>
          <button type="button" onClick={() => void handleLogout()}>
            <LogOut aria-hidden="true" size={17} />
            Keluar
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <p className={styles.eyebrow}>PRAKTIK KERJA LAPANGAN</p>
            <h1>
              {activeTab === "Ringkasan"
                ? "Ringkasan PKL"
                : activeTab === "Mitra"
                  ? "Mitra DU/DI"
                  : activeTab === "Pengajuan"
                    ? "Pengajuan siswa"
                    : activeTab === "Monitoring"
                      ? "Monitoring siswa"
                      : "Penilaian PKL"}
            </h1>
          </div>
          <div className={styles.topbarActions}>
            <span className={styles.roleTag}>{role}</span>
            <span className={styles.staffName}>{staffName}</span>
            <button
              type="button"
              className={styles.refreshButton}
              aria-label="Muat ulang data PKL"
              title="Muat ulang data"
              disabled={isLoading}
              onClick={() => void refreshData()}
            >
              <RefreshCw
                aria-hidden="true"
                size={17}
                className={isLoading ? styles.spinning : ""}
              />
            </button>
          </div>
        </header>

        <div className={styles.content}>
          {!canManagePkl ? (
            <p className={styles.mutedText}>
              Mode baca: perubahan data PKL hanya dapat dilakukan Admin atau
              Kepala Program.
            </p>
          ) : null}
          {error ? (
            <div className={styles.errorBanner} role="alert">
              <AlertCircle aria-hidden="true" size={18} />
              <span>{error}</span>
              <button type="button" onClick={() => void refreshData()}>
                Muat ulang
              </button>
            </div>
          ) : null}
          {notice ? (
            <div
              className={`${styles.notice} ${
                notice.kind === "error"
                  ? styles.noticeError
                  : notice.kind === "info"
                    ? styles.noticeInfo
                    : styles.noticeOk
              }`}
              role={notice.kind === "error" ? "alert" : "status"}
            >
              {notice.kind === "error" ? (
                <AlertCircle aria-hidden="true" size={17} />
              ) : (
                <CheckCircle2 aria-hidden="true" size={17} />
              )}
              {notice.message}
              <button
                type="button"
                aria-label="Tutup pemberitahuan"
                onClick={() => setNotice(null)}
              >
                <X aria-hidden="true" size={16} />
              </button>
            </div>
          ) : null}

          {isLoading ? (
            <div className={styles.loadingInline}>Memuat data...</div>
          ) : (
            <>
              {activeTab === "Ringkasan" ? (
                <section className={styles.dashboard}>
                  <div className={styles.hero}>
                    <div>
                      <p>RUANG KERJA PEMBIMBING</p>
                      <h2>Kelola proses PKL dengan teratur.</h2>
                      <span>
                        Tinjau pengajuan, dampingi jurnal, dan kelola penilaian
                        siswa TKJ dari satu tempat.
                      </span>
                    </div>
                    <ShieldCheck aria-hidden="true" size={45} />
                  </div>
                  <div className={styles.statsGrid}>
                    <StatCard
                      label="Siswa aktif PKL"
                      value={activeStudents.length}
                      note="pengajuan yang disetujui"
                      icon={<Users aria-hidden="true" size={19} />}
                    />
                    <StatCard
                      label="Mitra aktif"
                      value={activePartners.length}
                      note={`dari ${partners.length} mitra terdaftar`}
                      icon={<BriefcaseBusiness aria-hidden="true" size={19} />}
                    />
                    <StatCard
                      label="Menunggu verifikasi"
                      value={pendingApplications.length}
                      note="pengajuan siswa"
                      icon={<Clock3 aria-hidden="true" size={19} />}
                    />
                    <StatCard
                      label="Jurnal perlu ditinjau"
                      value={pendingJournals.length}
                      note="menunggu verifikasi"
                      icon={<BookOpen aria-hidden="true" size={19} />}
                    />
                  </div>
                  <div className={styles.dashboardGrid}>
                    <section className={styles.panel}>
                      <div className={styles.panelHeading}>
                        <div>
                          <p className={styles.eyebrow}>PERLU TINDAKAN</p>
                          <h2>Antrian pengajuan</h2>
                        </div>
                        <button
                          type="button"
                          className={styles.textButton}
                          onClick={() => setActiveTab("Pengajuan")}
                        >
                          Lihat semua
                        </button>
                      </div>
                      {pendingApplications.slice(0, 5).length > 0 ? (
                        <div className={styles.queueList}>
                          {pendingApplications.slice(0, 5).map((application) => (
                            <div
                              className={styles.queueItem}
                              key={application.id}
                            >
                              <div>
                                <strong>{application.studentName}</strong>
                                <small>
                                  {application.className} ·{" "}
                                  {application.partnerName}
                                </small>
                              </div>
                              <span className={styles.pendingBadge}>
                                Menunggu
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          title="Antrian kosong"
                          description="Pengajuan baru akan muncul setelah siswa mengirimkannya."
                        />
                      )}
                    </section>
                    <section className={styles.panel}>
                      <div className={styles.panelHeading}>
                        <div>
                          <p className={styles.eyebrow}>KAPASITAS</p>
                          <h2>Ringkasan mitra</h2>
                        </div>
                        <button
                          type="button"
                          className={styles.textButton}
                          onClick={() => setActiveTab("Mitra")}
                        >
                          Kelola
                        </button>
                      </div>
                      {activePartners.slice(0, 5).map((partner) => (
                        <div className={styles.capacityItem} key={partner.id}>
                          <div>
                            <strong>{partner.name}</strong>
                            <small>
                              {partner.occupied}/{partner.quota} kuota terisi
                            </small>
                          </div>
                          <div
                            className={styles.progress}
                            aria-label={`${partner.occupied} dari ${partner.quota} kuota terisi`}
                          >
                            <span
                              style={{
                                width: `${
                                  partner.quota > 0
                                    ? Math.min(
                                        100,
                                        (partner.occupied / partner.quota) *
                                          100,
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                      {activePartners.length === 0 ? (
                        <EmptyState
                          title="Belum ada mitra aktif"
                          description="Tambahkan mitra agar siswa dapat mulai mengajukan PKL."
                        />
                      ) : null}
                    </section>
                  </div>
                </section>
              ) : null}

              {activeTab === "Mitra" ? (
                <section>
                  <div className={styles.sectionHeading}>
                    <div>
                      <p className={styles.eyebrow}>DUNIA USAHA / INDUSTRI</p>
                      <h2>Daftar mitra PKL</h2>
                      <p>
                        Kelola bidang praktik dan kapasitas penerimaan siswa.
                      </p>
                    </div>
                    {canManagePkl ? (
                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={openAddPartner}
                      >
                        <Plus aria-hidden="true" size={17} />
                        Tambah mitra
                      </button>
                    ) : null}
                  </div>
                  <label className={styles.searchBox}>
                    <Search aria-hidden="true" size={17} />
                    <input
                      type="search"
                      value={partnerSearch}
                      onChange={(event) => setPartnerSearch(event.target.value)}
                      placeholder="Cari nama, bidang, atau kota"
                      aria-label="Cari mitra"
                    />
                  </label>
                  {filteredPartners.length > 0 ? (
                    <div className={styles.partnerGrid}>
                      {filteredPartners.map((partner) => (
                        <article
                          className={styles.partnerCard}
                          key={partner.id}
                        >
                          <div className={styles.partnerCardHeader}>
                            <span className={styles.partnerIcon}>
                              <BriefcaseBusiness
                                aria-hidden="true"
                                size={20}
                              />
                            </span>
                            <StatusBadge status={partner.status} />
                          </div>
                          <h3>{partner.name}</h3>
                          <p className={styles.partnerMeta}>
                            {partner.field} · {partner.city}
                          </p>
                          <p className={styles.partnerDescription}>
                            {partner.description || "Belum ada keterangan mitra."}
                          </p>
                          <div className={styles.partnerCapacity}>
                            <span>
                              Kuota{" "}
                              <strong>
                                {partner.occupied}/{partner.quota}
                              </strong>
                            </span>
                            <div className={styles.progress}>
                              <span
                                style={{
                                  width: `${
                                    partner.quota > 0
                                      ? Math.min(
                                          100,
                                          (partner.occupied / partner.quota) *
                                            100,
                                        )
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                          {canManagePkl ? (
                            <div className={styles.partnerActions}>
                              <button
                                type="button"
                                className={styles.secondaryButton}
                                disabled={busy}
                                onClick={() => openEditPartner(partner)}
                              >
                                Ubah
                              </button>
                              <button
                                type="button"
                                className={styles.secondaryButton}
                                disabled={busy}
                                onClick={() => void togglePartner(partner)}
                              >
                                {partner.status === "Aktif"
                                  ? "Nonaktifkan"
                                  : "Aktifkan"}
                              </button>
                              <button
                                type="button"
                                className={styles.dangerButton}
                                disabled={busy || partner.occupied > 0}
                                title={
                                  partner.occupied > 0
                                    ? "Mitra dengan siswa aktif tidak dapat dihapus."
                                    : "Hapus mitra"
                                }
                                onClick={() => void removePartner(partner)}
                              >
                                Hapus
                              </button>
                            </div>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title={
                        partners.length === 0
                          ? "Belum ada mitra"
                          : "Mitra tidak ditemukan"
                      }
                      description={
                        partners.length === 0
                          ? canManagePkl
                            ? "Tambahkan mitra DU/DI agar siswa dapat mengirim pengajuan."
                            : "Belum ada mitra DU/DI yang terdaftar."
                          : "Ubah kata kunci pencarian."
                      }
                      action={
                        partners.length === 0 && canManagePkl ? (
                          <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={openAddPartner}
                          >
                            <Plus aria-hidden="true" size={16} />
                            Tambah mitra pertama
                          </button>
                        ) : undefined
                      }
                    />
                  )}
                </section>
              ) : null}

              {activeTab === "Pengajuan" ? (
                <section>
                  <div className={styles.sectionHeading}>
                    <div>
                      <p className={styles.eyebrow}>TINJAUAN PENGELOLA</p>
                      <h2>Pengajuan dari siswa</h2>
                      <p>
                        Persetujuan akan memperbarui kuota mitra secara
                        bersamaan.
                      </p>
                    </div>
                    <button
                      type="button"
                      className={styles.downloadButton}
                      disabled={
                        isDownloadingRoster ||
                        approvedApplicationsForPdf.length === 0
                      }
                      onClick={() => void downloadApprovedRoster()}
                    >
                      <Download aria-hidden="true" size={16} />
                      {isDownloadingRoster
                        ? "Menyiapkan PDF..."
                        : "Unduh PDF siswa disetujui"}
                    </button>
                  </div>
                  <div className={styles.filters}>
                    {applicationFilterOptions.map(({ status, count }) => (
                      <button
                        type="button"
                        key={status}
                        aria-pressed={applicationFilter === status}
                        className={
                          applicationFilter === status
                            ? styles.filterActive
                            : ""
                        }
                        onClick={() => {
                          setApplicationFilter(status);
                          setApplicationColumnFilters(
                            emptyApplicationColumnFilters,
                          );
                        }}
                      >
                        {status} ({count})
                      </button>
                    ))}
                  </div>
                  {filteredApplications.length > 0 ? (
                    <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            {(
                              [
                                ["student", "Siswa"],
                                ["partner", "Mitra tujuan"],
                                ["date", "Tanggal"],
                                ["status", "Status"],
                                ["action", "Tindakan"],
                              ] as const
                            ).map(([column, label]) => (
                              <th
                                key={column}
                                aria-sort={
                                  applicationSort.column === column
                                    ? applicationSort.direction === "asc"
                                      ? "ascending"
                                      : "descending"
                                    : "none"
                                }
                              >
                                <button
                                  type="button"
                                  className={styles.sortButton}
                                  aria-label={`Urutkan berdasarkan ${label}`}
                                  onClick={() =>
                                    toggleApplicationSort(column)
                                  }
                                >
                                  {label}
                                  <ArrowDownUp
                                    aria-hidden="true"
                                    size={13}
                                  />
                                </button>
                              </th>
                            ))}
                          </tr>
                          <tr className={styles.tableFilterRow}>
                            <th>
                              <input
                                type="search"
                                value={applicationColumnFilters.student}
                                onChange={(event) =>
                                  setApplicationColumnFilters((current) => ({
                                    ...current,
                                    student: event.target.value,
                                  }))
                                }
                                placeholder="Cari nama / kelas"
                                aria-label="Filter siswa"
                              />
                            </th>
                            <th>
                              <input
                                type="search"
                                value={applicationColumnFilters.partner}
                                onChange={(event) =>
                                  setApplicationColumnFilters((current) => ({
                                    ...current,
                                    partner: event.target.value,
                                  }))
                                }
                                placeholder="Cari mitra"
                                aria-label="Filter mitra tujuan"
                              />
                            </th>
                            <th>
                              <input
                                type="date"
                                value={applicationColumnFilters.date}
                                onChange={(event) =>
                                  setApplicationColumnFilters((current) => ({
                                    ...current,
                                    date: event.target.value,
                                  }))
                                }
                                aria-label="Filter tanggal pengajuan"
                              />
                            </th>
                            <th>
                              <select
                                value={applicationColumnFilters.status}
                                onChange={(event) =>
                                  setApplicationColumnFilters((current) => ({
                                    ...current,
                                    status: event.target.value,
                                  }))
                                }
                                aria-label="Filter status"
                              >
                                <option value="">Semua status</option>
                                {[
                                  "Menunggu",
                                  "Disetujui",
                                  "Ditolak",
                                  "Dibatalkan",
                                ].map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </th>
                            <th>
                              <select
                                value={applicationColumnFilters.action}
                                onChange={(event) =>
                                  setApplicationColumnFilters((current) => ({
                                    ...current,
                                    action: event.target.value,
                                  }))
                                }
                                aria-label="Filter tindakan"
                              >
                                <option value="">Semua tindakan</option>
                                <option value="Perlu ditinjau">
                                  Perlu ditinjau
                                </option>
                                <option value="Tidak ada tindakan">
                                  Tidak ada tindakan
                                </option>
                              </select>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredApplications.map((application) => (
                            <tr key={application.id}>
                              <td>
                                <strong>{application.studentName}</strong>
                                <small>
                                  {application.className}
                                  {application.studentId
                                    ? ` · NIS ${application.studentId}`
                                    : ""}
                                </small>
                                {application.status === "Disetujui" ? (
                                  <>
                                    {placementByStudent.get(
                                      application.studentUid,
                                    )?.schoolMentorName ? (
                                      <small className={styles.mentorLine}>
                                        Pembimbing Sekolah:{" "}
                                        {
                                          placementByStudent.get(
                                            application.studentUid,
                                          )?.schoolMentorName
                                        }
                                      </small>
                                    ) : null}
                                    {canManagePkl ? (
                                      <button
                                        type="button"
                                        className={styles.inlineMentorButton}
                                        onClick={() =>
                                          openMentorInput(application)
                                        }
                                      >
                                        <UserRoundPen
                                          aria-hidden="true"
                                          size={13}
                                        />
                                        {placementByStudent.get(
                                          application.studentUid,
                                        )?.schoolMentorName
                                          ? "Ubah Pembimbing"
                                          : "Input Pembimbing"}
                                      </button>
                                    ) : null}
                                  </>
                                ) : null}
                              </td>
                              <td>{application.partnerName}</td>
                              <td>
                                {application.createdAt
                                  ? application.createdAt
                                      .toDate()
                                      .toLocaleDateString("id-ID")
                                  : "—"}
                              </td>
                              <td>
                                <StatusBadge status={application.status} />
                              </td>
                              <td>
                                {application.status === "Menunggu" &&
                                canManagePkl ? (
                                  <div className={styles.rowActions}>
                                    <button
                                      type="button"
                                      className={styles.approveButton}
                                      disabled={busy}
                                      onClick={() =>
                                        void updateApplication(
                                          application,
                                          "Disetujui",
                                        )
                                      }
                                    >
                                      <Check aria-hidden="true" size={14} />
                                      Setujui
                                    </button>
                                    <button
                                      type="button"
                                      className={styles.dangerButton}
                                      disabled={busy}
                                      onClick={() =>
                                        void updateApplication(
                                          application,
                                          "Ditolak",
                                        )
                                      }
                                    >
                                      Tolak
                                    </button>
                                  </div>
                                ) : application.status === "Menunggu" ? (
                                  <span className={styles.mutedText}>
                                    Menunggu tinjauan
                                  </span>
                                ) : (
                                  <span className={styles.mutedText}>
                                    Sudah ditinjau
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <EmptyState
                      title={
                        applications.length === 0
                          ? "Belum ada pengajuan"
                          : "Tidak ada pengajuan yang cocok"
                      }
                      description={
                        applications.length === 0
                          ? "Pengajuan siswa akan muncul di sini setelah dikirim."
                          : "Coba pilih status lain atau periksa kembali filter pengajuan."
                      }
                    />
                  )}
                </section>
              ) : null}

              {activeTab === "Monitoring" ? (
                <section>
                  <div className={styles.sectionHeading}>
                    <div>
                      <p className={styles.eyebrow}>PENDAMPINGAN</p>
                      <h2>Monitoring siswa PKL</h2>
                      <p>
                        Tinjau penempatan, jurnal, kehadiran, dan progres
                        verifikasi.
                      </p>
                    </div>
                  </div>
                  {activeStudents.length > 0 ? (
                    <div className={styles.monitorList}>
                      {activeStudents.map((application) => {
                        const studentJournals = journals.filter(
                          (journal) =>
                            journal.studentUid === application.studentUid,
                        );
                        const studentAttendance = attendance.filter(
                          (entry) =>
                            entry.studentUid === application.studentUid,
                        );
                        return (
                          <article
                            className={styles.monitorCard}
                            key={application.studentUid}
                          >
                            <div className={styles.monitorHeader}>
                              <div className={styles.studentAvatar}>
                                {application.studentName
                                  .split(/\s+/)
                                  .slice(0, 2)
                                  .map((word) => word[0])
                                  .join("")
                                  .toUpperCase()}
                              </div>
                              <div className={styles.monitorIdentity}>
                                <h3>{application.studentName}</h3>
                                <p>
                                  {application.className} ·{" "}
                                  {application.partnerName}
                                </p>
                                {placementByStudent.get(
                                  application.studentUid,
                                )?.schoolMentorName ? (
                                  <p className={styles.mentorLine}>
                                    Pembimbing Sekolah:{" "}
                                    <strong>
                                      {
                                        placementByStudent.get(
                                          application.studentUid,
                                        )?.schoolMentorName
                                      }
                                    </strong>
                                  </p>
                                ) : null}
                              </div>
                              <span className={styles.activeBadge}>
                                PKL aktif
                              </span>
                            </div>
                            <div className={styles.monitorStats}>
                              <span>
                                <BookOpen aria-hidden="true" size={15} />
                                {studentJournals.length} jurnal
                              </span>
                              <span>
                                <Clock3 aria-hidden="true" size={15} />
                                {studentAttendance.length} hari hadir
                              </span>
                              <span>
                                <CheckCircle2 aria-hidden="true" size={15} />
                                {
                                  studentJournals.filter(
                                    (journal) =>
                                      journal.status === "Terverifikasi",
                                  ).length
                                }{" "}
                                jurnal terverifikasi
                              </span>
                            </div>
                            <details className={styles.journalDetails}>
                              <summary>
                                Lihat jurnal{" "}
                                {studentJournals.length
                                  ? `(${studentJournals.length})`
                                  : ""}
                              </summary>
                              {studentJournals.length > 0 ? (
                                <div className={styles.journalList}>
                                  {studentJournals.map((journal) => (
                                    <div
                                      className={styles.journalItem}
                                      key={journal.id}
                                    >
                                      <div className={styles.journalItemHeader}>
                                        <strong>
                                          {formatPklDate(journal.date)}
                                        </strong>
                                        <StatusBadge status={journal.status} />
                                      </div>
                                      <p>{journal.activity}</p>
                                      {journal.obstacles ? (
                                        <small>
                                          Kendala: {journal.obstacles}
                                        </small>
                                      ) : null}
                                      {journal.status ===
                                        "Menunggu Verifikasi" &&
                                      canManagePkl ? (
                                        <div className={styles.rowActions}>
                                          <button
                                            type="button"
                                            className={styles.approveButton}
                                            disabled={busy}
                                            onClick={() =>
                                              void reviewJournal(
                                                journal,
                                                "Terverifikasi",
                                              )
                                            }
                                          >
                                            <Check aria-hidden="true" size={14} />
                                            Verifikasi
                                          </button>
                                          <button
                                            type="button"
                                            className={styles.dangerButton}
                                            disabled={busy}
                                            onClick={() =>
                                              void reviewJournal(
                                                journal,
                                                "Perlu Perbaikan",
                                              )
                                            }
                                          >
                                            Perlu perbaikan
                                          </button>
                                        </div>
                                      ) : null}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className={styles.mutedText}>
                                  Siswa belum mengirim jurnal.
                                </p>
                              )}
                            </details>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      title="Belum ada siswa aktif"
                      description="Siswa yang pengajuan PKL-nya disetujui akan tampil di sini."
                    />
                  )}
                </section>
              ) : null}

              {activeTab === "Penilaian" ? (
                <section>
                  <div className={styles.sectionHeading}>
                    <div>
                      <p className={styles.eyebrow}>HASIL AKHIR PKL</p>
                      <h2>Penilaian siswa</h2>
                      <p>
                        Nilai disimpan terpisah: industri untuk sertifikat dan
                        sekolah untuk rapor.
                      </p>
                    </div>
                  </div>
                  <div className={styles.assessmentSwitch}>
                    {(["Industri", "Sekolah"] as const).map((mode) => (
                      <button
                        type="button"
                        key={mode}
                        className={
                          assessmentMode === mode ? styles.assessmentActive : ""
                        }
                        onClick={() => setAssessmentMode(mode)}
                      >
                        {mode === "Industri"
                          ? "Pembimbing industri · Sertifikat"
                          : "Pembimbing sekolah · Rapor"}
                      </button>
                    ))}
                  </div>
                  {activeStudents.length > 0 ? (
                    <div className={styles.assessmentList}>
                      {activeStudents.map((application) =>
                        assessmentMode === "Industri" ? (
                          <IndustryAssessment
                            key={application.studentUid}
                            application={application}
                            grade={industryDraft(application)}
                            onChange={(key, value) =>
                              updateIndustryDraft(application, key, value)
                            }
                            onSave={() => void saveIndustryGrade(application)}
                            busy={busy}
                            readOnly={!canManagePkl}
                          />
                        ) : (
                          <SchoolAssessment
                            key={application.studentUid}
                            application={application}
                            grade={schoolDraft(application)}
                            onChange={(key, value) =>
                              updateSchoolDraft(application, key, value)
                            }
                            onSave={() => void saveSchoolGrade(application)}
                            busy={busy}
                            readOnly={!canManagePkl}
                          />
                        ),
                      )}
                    </div>
                  ) : (
                    <EmptyState
                      title="Belum ada siswa untuk dinilai"
                      description="Penilaian aktif setelah pengajuan siswa disetujui."
                    />
                  )}
                </section>
              ) : null}
            </>
          )}
        </div>
      </main>

      {showPartnerForm && canManagePkl ? (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowPartnerForm(false);
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="partner-form-title"
          >
            <div className={styles.modalHeading}>
              <div>
                <p className={styles.eyebrow}>DATA MITRA</p>
                <h2 id="partner-form-title">
                  {editingPartner ? "Ubah data mitra" : "Tambah mitra baru"}
                </h2>
              </div>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Tutup formulir"
                onClick={() => setShowPartnerForm(false)}
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <form className={styles.partnerForm} onSubmit={savePartner}>
              <label>
                Nama perusahaan
                <input
                  type="text"
                  value={partnerForm.name}
                  onChange={(event) =>
                    setPartnerForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  maxLength={120}
                  required
                />
              </label>
              <div className={styles.formGrid}>
                <label>
                  Bidang
                  <select
                    value={partnerForm.field}
                    onChange={(event) =>
                      setPartnerForm((current) => ({
                        ...current,
                        field: event.target.value,
                      }))
                    }
                  >
                    {pklPartnerFields.map((field) => (
                      <option key={field}>{field}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Kota
                  <input
                    type="text"
                    value={partnerForm.city}
                    onChange={(event) =>
                      setPartnerForm((current) => ({
                        ...current,
                        city: event.target.value,
                      }))
                    }
                    maxLength={80}
                    required
                  />
                </label>
              </div>
              <label>
                Kuota siswa
                <input
                  type="number"
                  min={editingPartner?.occupied ?? 1}
                  step={1}
                  value={partnerForm.quota}
                  onChange={(event) =>
                    setPartnerForm((current) => ({
                      ...current,
                      quota: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Deskripsi bidang praktik
                <textarea
                  rows={4}
                  value={partnerForm.description}
                  onChange={(event) =>
                    setPartnerForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  maxLength={800}
                />
              </label>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setShowPartnerForm(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={busy}
                >
                  {busy ? "Menyimpan..." : "Simpan mitra"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
      {mentorApplication && canManagePkl ? (
        <div className={styles.modalBackdrop}>
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mentor-form-title"
          >
            <div className={styles.modalHeading}>
              <div>
                <p className={styles.eyebrow}>PEMBIMBING SEKOLAH</p>
                <h2 id="mentor-form-title">
                  Input pembimbing — {mentorApplication.studentName}
                </h2>
              </div>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Tutup formulir pembimbing"
                onClick={() => setMentorApplication(null)}
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <form className={styles.partnerForm} onSubmit={saveSchoolMentor}>
              <label>
                Nama pembimbing sekolah
                <input
                  type="text"
                  value={mentorName}
                  onChange={(event) => setMentorName(event.target.value)}
                  maxLength={120}
                  autoComplete="name"
                  required
                />
              </label>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={isSavingMentor}
                  onClick={() => setMentorApplication(null)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={isSavingMentor}
                >
                  {isSavingMentor ? "Menyimpan..." : "Simpan pembimbing"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: number;
  note: string;
  icon: ReactNode;
}) {
  return (
    <article className={styles.statCard}>
      <span className={styles.statIcon}>{icon}</span>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>{note}</span>
    </article>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusClass =
    status === "Disetujui" ||
    status === "Aktif" ||
    status === "Terverifikasi"
      ? styles.badgeSuccess
      : status === "Ditolak" ||
          status === "Tidak Aktif" ||
          status === "Perlu Perbaikan"
        ? styles.badgeError
        : status === "Dibatalkan"
          ? styles.badgeMuted
          : styles.badgePending;
  return <span className={`${styles.badge} ${statusClass}`}>{status}</span>;
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.emptyState}>
      <span>
        <BriefcaseBusiness aria-hidden="true" size={21} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

function IndustryAssessment({
  application,
  grade,
  onChange,
  onSave,
  busy,
  readOnly,
}: {
  application: PklApplication;
  grade: PklIndustryGrade;
  onChange: (
    key: keyof Omit<
      PklIndustryGrade,
      | "id"
      | "studentUid"
      | "studentName"
      | "className"
      | "partnerName"
      | "updatedAt"
    >,
    value: string,
  ) => void;
  onSave: () => void;
  busy: boolean;
  readOnly: boolean;
}) {
  const average = getIndustryScore(grade);
  return (
    <article className={styles.assessmentCard}>
      <div className={styles.assessmentHeader}>
        <div>
          <h3>{application.studentName}</h3>
          <p>
            {application.className} · {application.partnerName}
          </p>
        </div>
        <div className={styles.gradeSummary}>
          <strong>{average ?? "—"}</strong>
          <small>{average === null ? "Belum dinilai" : getPklPredicate(average)}</small>
        </div>
      </div>
      <label className={styles.assessorField}>
        Nama pembimbing industri
        <input
          type="text"
          value={grade.assessorName}
          onChange={(event) => onChange("assessorName", event.target.value)}
          maxLength={120}
          disabled={readOnly}
        />
      </label>
      <div className={styles.scoreFields}>
        {industryCriteria.map(({ key, label }) => (
          <label key={key}>
            {label}
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={grade[key]}
              onChange={(event) => onChange(key, event.target.value)}
              disabled={readOnly}
            />
          </label>
        ))}
      </div>
      <div className={styles.assessmentFooter}>
        <span>
          <Award aria-hidden="true" size={15} />
          Nilai sertifikat
        </span>
        {!readOnly ? (
          <button
            type="button"
            className={styles.primaryButton}
            disabled={busy || !grade.assessorName.trim()}
            onClick={onSave}
          >
            Simpan nilai
          </button>
        ) : null}
      </div>
    </article>
  );
}

function SchoolAssessment({
  application,
  grade,
  onChange,
  onSave,
  busy,
  readOnly,
}: {
  application: PklApplication;
  grade: PklSchoolGrade;
  onChange: (
    key: keyof Omit<
      PklSchoolGrade,
      "id" | "studentUid" | "studentName" | "className" | "updatedAt"
    >,
    value: string,
  ) => void;
  onSave: () => void;
  busy: boolean;
  readOnly: boolean;
}) {
  const average = getSchoolScore(grade);
  return (
    <article className={styles.assessmentCard}>
      <div className={styles.assessmentHeader}>
        <div>
          <h3>{application.studentName}</h3>
          <p>
            {application.className} · {application.partnerName}
          </p>
        </div>
        <div className={styles.gradeSummary}>
          <strong>{average ?? "—"}</strong>
          <small>{average === null ? "Belum dinilai" : getPklPredicate(average)}</small>
        </div>
      </div>
      <label className={styles.assessorField}>
        Nama pembimbing sekolah
        <input
          type="text"
          value={grade.assessorName}
          onChange={(event) => onChange("assessorName", event.target.value)}
          maxLength={120}
          disabled={readOnly}
        />
      </label>
      <div className={styles.scoreFields}>
        {schoolCriteria.map(({ key, label }) => (
          <label key={key}>
            {label}
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={grade[key]}
              onChange={(event) => onChange(key, event.target.value)}
              disabled={readOnly}
            />
          </label>
        ))}
      </div>
      <div className={styles.assessmentFooter}>
        <span>
          <Award aria-hidden="true" size={15} />
          Nilai rapor
        </span>
        {!readOnly ? (
          <button
            type="button"
            className={styles.primaryButton}
            disabled={busy || !grade.assessorName.trim()}
            onClick={onSave}
          >
            Simpan nilai
          </button>
        ) : null}
      </div>
    </article>
  );
}
