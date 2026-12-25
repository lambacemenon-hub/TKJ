import type { DocumentData } from "firebase/firestore";
import { Timestamp } from "firebase/firestore";

export type PklPartner = {
  id: string;
  name: string;
  field: string;
  city: string;
  quota: number;
  occupied: number;
  status: "Aktif" | "Tidak Aktif";
  description: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type PklApplicationStatus =
  | "Menunggu"
  | "Disetujui"
  | "Ditolak"
  | "Dibatalkan";

export type PklApplication = {
  id: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  className: string;
  gender?: string;
  partnerId: string;
  partnerName: string;
  createdAt?: Timestamp;
  status: PklApplicationStatus;
};

export type PklPlacement = {
  id: string;
  studentUid: string;
  applicationId: string;
  partnerId: string;
  partnerName: string;
  status: "Aktif" | "Selesai";
  schoolMentorName?: string;
  startedAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type PklLetterheadLogo = {
  src: string;
  driveFileId: string;
};

export type PklLetterhead = {
  provinceLogo: PklLetterheadLogo | null;
  departmentLogo: PklLetterheadLogo | null;
  schoolLogo: PklLetterheadLogo | null;
};

export type PklJournalStatus =
  | "Menunggu Verifikasi"
  | "Terverifikasi"
  | "Perlu Perbaikan";

export type PklJournal = {
  id: string;
  studentUid: string;
  applicationId: string;
  studentName: string;
  className: string;
  date: string;
  activity: string;
  obstacles: string;
  photoCaption: string;
  status: PklJournalStatus;
  createdAt?: Timestamp;
};

export type PklAttendance = {
  id: string;
  studentUid: string;
  applicationId: string;
  studentName: string;
  date: string;
  checkinAt: Timestamp;
  checkoutAt: Timestamp | null;
};

export type PklIndustryGrade = {
  id: string;
  studentUid: string;
  studentName: string;
  className: string;
  partnerName: string;
  assessorName: string;
  technicalSkill: number;
  disciplineResponsibility: number;
  teamworkCommunication: number;
  workQuality: number;
  safetyAndAttitude: number;
  updatedAt?: Timestamp;
};

export type PklSchoolGrade = {
  id: string;
  studentUid: string;
  studentName: string;
  className: string;
  assessorName: string;
  attendanceAndJournal: number;
  reportCompleteness: number;
  attitudeAndEthics: number;
  guidanceAndPresentation: number;
  updatedAt?: Timestamp;
};

export const pklCollections = {
  partners: "pklMitra",
  applications: "pklPengajuan",
  placements: "pklPenempatan",
  journals: "pklJurnal",
  attendance: "pklAbsensi",
  industryGrades: "pklNilaiIndustri",
  schoolGrades: "pklNilaiSekolah",
} as const;

export function isPklEligibleClass(className: string): boolean {
  return className.trim().split(/\s+/)[0]?.toUpperCase() === "XII";
}

export const pklPartnerFields = [
  "Teknologi",
  "Jaringan",
  "Komputer",
  "Lainnya",
] as const;

export const industryCriteria = [
  { key: "technicalSkill", label: "Keterampilan teknis" },
  { key: "disciplineResponsibility", label: "Disiplin & tanggung jawab" },
  { key: "teamworkCommunication", label: "Kerja sama & komunikasi" },
  { key: "workQuality", label: "Kualitas hasil kerja" },
  { key: "safetyAndAttitude", label: "K3 & sikap kerja" },
] as const satisfies readonly {
  key: keyof Omit<PklIndustryGrade, "id" | "studentUid" | "studentName" | "className" | "partnerName" | "assessorName" | "updatedAt">;
  label: string;
}[];

export const schoolCriteria = [
  { key: "attendanceAndJournal", label: "Kehadiran & jurnal" },
  { key: "reportCompleteness", label: "Kelengkapan laporan PKL" },
  { key: "attitudeAndEthics", label: "Sikap & etika" },
  { key: "guidanceAndPresentation", label: "Bimbingan & presentasi" },
] as const satisfies readonly {
  key: keyof Omit<PklSchoolGrade, "id" | "studentUid" | "studentName" | "className" | "assessorName" | "updatedAt">;
  label: string;
}[];

export function readPklDocument<T>(id: string, data: DocumentData): T {
  return { id, ...data } as T;
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatPklDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}

export function formatPklTime(value: Timestamp | null | undefined): string {
  return value
    ? value.toDate().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
}

export function getPklAverage(scores: readonly number[]): number | null {
  if (scores.length === 0 || scores.some((score) => !Number.isFinite(score))) {
    return null;
  }
  return Math.round(scores.reduce((total, score) => total + score, 0) / scores.length);
}

export function getPklPredicate(score: number): string {
  if (score >= 90) return "Sangat Baik";
  if (score >= 80) return "Baik";
  if (score >= 70) return "Cukup";
  return "Perlu Bimbingan";
}

export function getPklErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : "";

  if (code === "permission-denied") {
    return "Akses ditolak. Pastikan role akun dan Firestore Rules PKL sudah sesuai.";
  }
  if (code === "unavailable") {
    return "Firestore tidak dapat dijangkau. Periksa koneksi internet lalu coba lagi.";
  }
  return error instanceof Error
    ? error.message
    : "Permintaan PKL gagal. Silakan coba kembali.";
}
