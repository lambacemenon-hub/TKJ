"use client";

import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  Award,
  AlertTriangle,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { db } from "@/lib/firebase";
import {
  formatPklDate,
  formatPklTime,
  getPklAverage,
  getPklErrorMessage,
  getPklPredicate,
  localDateKey,
  pklCollections,
  pklPartnerFields,
  readPklDocument,
  type PklApplication,
  type PklAttendance,
  type PklIndustryGrade,
  type PklJournal,
  type PklPartner,
  type PklSchoolGrade,
} from "@/lib/pkl";
import styles from "./StudentPkl.module.css";

type StudentPklProps = {
  studentUid: string;
  studentName: string;
  studentId: string;
  className: string;
  studentGender: string;
};

type StudentTab =
  | "Beranda"
  | "Cari Mitra"
  | "Pengajuan Saya"
  | "Jurnal Harian"
  | "Absensi"
  | "Nilai & Sertifikat";

type Notice = { kind: "success" | "error"; message: string };

const tabs: { label: StudentTab; icon: typeof BriefcaseBusiness }[] = [
  { label: "Beranda", icon: ShieldCheck },
  { label: "Cari Mitra", icon: Search },
  { label: "Pengajuan Saya", icon: FileText },
  { label: "Jurnal Harian", icon: BookOpen },
  { label: "Absensi", icon: Clock3 },
  { label: "Nilai & Sertifikat", icon: Award },
];

function sortByDate<T extends { date?: string; createdAt?: { toMillis(): number } }>(
  records: T[],
): T[] {
  return records.sort((a, b) => {
    const dateOrder = (b.date ?? "").localeCompare(a.date ?? "");
    if (dateOrder !== 0) return dateOrder;
    return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
  });
}

function getIndustryScore(grade: PklIndustryGrade | null): number | null {
  return grade
    ? getPklAverage([
        grade.technicalSkill,
        grade.disciplineResponsibility,
        grade.teamworkCommunication,
        grade.workQuality,
        grade.safetyAndAttitude,
      ])
    : null;
}

function getSchoolScore(grade: PklSchoolGrade | null): number | null {
  return grade
    ? getPklAverage([
        grade.attendanceAndJournal,
        grade.reportCompleteness,
        grade.attitudeAndEthics,
        grade.guidanceAndPresentation,
      ])
    : null;
}

export function StudentPkl({
  studentUid,
  studentName,
  studentId,
  className,
  studentGender,
}: StudentPklProps) {
  const [activeTab, setActiveTab] = useState<StudentTab>("Beranda");
  const [partners, setPartners] = useState<PklPartner[]>([]);
  const [applications, setApplications] = useState<PklApplication[]>([]);
  const [journals, setJournals] = useState<PklJournal[]>([]);
  const [attendance, setAttendance] = useState<PklAttendance[]>([]);
  const [industryGrade, setIndustryGrade] = useState<PklIndustryGrade | null>(
    null,
  );
  const [schoolGrade, setSchoolGrade] = useState<PklSchoolGrade | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [quotaFullPartnerName, setQuotaFullPartnerName] = useState<
    string | null
  >(null);
  const [fieldFilter, setFieldFilter] = useState("Semua");
  const [partnerSearch, setPartnerSearch] = useState("");
  const [journalForm, setJournalForm] = useState({
    date: localDateKey(),
    activity: "",
    obstacles: "",
    photoCaption: "",
  });
  const [printView, setPrintView] = useState<"certificate" | "report" | null>(
    null,
  );
  const hasSetDefaultTab = useRef(false);

  const refreshData = useCallback(async () => {
    setError("");
    try {
      const [
        partnerSnapshot,
        applicationSnapshot,
        journalSnapshot,
        attendanceSnapshot,
        industrySnapshot,
        schoolSnapshot,
      ] = await Promise.all([
        getDocs(
          query(
            collection(db, pklCollections.partners),
            where("status", "==", "Aktif"),
          ),
        ),
        getDocs(
          query(
            collection(db, pklCollections.applications),
            where("studentUid", "==", studentUid),
          ),
        ),
        getDocs(
          query(
            collection(db, pklCollections.journals),
            where("studentUid", "==", studentUid),
          ),
        ),
        getDocs(
          query(
            collection(db, pklCollections.attendance),
            where("studentUid", "==", studentUid),
          ),
        ),
        getDocs(
          query(
            collection(db, pklCollections.industryGrades),
            where("studentUid", "==", studentUid),
          ),
        ),
        getDocs(
          query(
            collection(db, pklCollections.schoolGrades),
            where("studentUid", "==", studentUid),
          ),
        ),
      ]);

      setPartners(
        partnerSnapshot.docs
          .map((item) =>
            readPklDocument<PklPartner>(item.id, item.data()),
          )
          .sort((a, b) => a.name.localeCompare(b.name, "id")),
      );
      const loadedApplications = applicationSnapshot.docs.map((item) =>
        readPklDocument<PklApplication>(item.id, item.data()),
      );
      setApplications(loadedApplications);
      if (!hasSetDefaultTab.current) {
        hasSetDefaultTab.current = true;
        setActiveTab(
          loadedApplications.some(
            (application) => application.status === "Disetujui",
          )
            ? "Absensi"
            : "Pengajuan Saya",
        );
      }
      setJournals(
        sortByDate(
          journalSnapshot.docs.map((item) =>
            readPklDocument<PklJournal>(item.id, item.data()),
          ),
        ),
      );
      setAttendance(
        sortByDate(
          attendanceSnapshot.docs.map((item) =>
            readPklDocument<PklAttendance>(item.id, item.data()),
          ),
        ),
      );
      setIndustryGrade(
        industrySnapshot.empty
          ? null
          : readPklDocument<PklIndustryGrade>(
              industrySnapshot.docs[0].id,
              industrySnapshot.docs[0].data(),
            ),
      );
      setSchoolGrade(
        schoolSnapshot.empty
          ? null
          : readPklDocument<PklSchoolGrade>(
              schoolSnapshot.docs[0].id,
              schoolSnapshot.docs[0].data(),
            ),
      );
    } catch (loadError) {
      setError(getPklErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [studentUid]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void refreshData();
    });
    return () => {
      active = false;
    };
  }, [refreshData]);

  const today = localDateKey();
  const todayAttendance = attendance.find((entry) => entry.date === today);
  const activeApplication = applications.find(
    (application) => application.status === "Disetujui",
  );
  const pendingApplications = applications.filter(
    (application) => application.status === "Menunggu",
  );
  const verifiedJournals = journals.filter(
    (journal) => journal.status === "Terverifikasi",
  ).length;
  const industryScore = getIndustryScore(industryGrade);
  const schoolScore = getSchoolScore(schoolGrade);

  const filteredPartners = useMemo(
    () =>
      partners.filter((partner) => {
        const matchesField =
          fieldFilter === "Semua" ||
          partner.field === fieldFilter ||
          (fieldFilter === "Lainnya" &&
            !pklPartnerFields
              .slice(0, -1)
              .includes(partner.field as (typeof pklPartnerFields)[number]));
        const matchesSearch = `${partner.name} ${partner.city} ${partner.field}`
          .toLowerCase()
          .includes(partnerSearch.trim().toLowerCase());
        return matchesField && matchesSearch;
      }),
    [fieldFilter, partnerSearch, partners],
  );

  const notify = (kind: Notice["kind"], message: string) => {
    setNotice({ kind, message });
  };

  const applyToPartner = async (partner: PklPartner) => {
    const alreadyApplied = applications.some(
      (application) =>
        application.partnerId === partner.id &&
        ["Menunggu", "Disetujui"].includes(application.status),
    );
    if (alreadyApplied) {
      notify("error", "Pengajuan untuk mitra ini masih aktif.");
      return;
    }
    if (!studentGender.trim()) {
      notify(
        "error",
        "Jenis kelamin belum diisi di profil akun. Hubungi admin untuk melengkapi data sebelum mengajukan PKL.",
      );
      return;
    }
    if (partner.occupied >= partner.quota) {
      setQuotaFullPartnerName(partner.name);
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const partnerRef = doc(db, pklCollections.partners, partner.id);
      const applicationRef = doc(collection(db, pklCollections.applications));
      await runTransaction(db, async (transaction) => {
        const partnerSnapshot = await transaction.get(partnerRef);
        if (!partnerSnapshot.exists()) {
          throw new Error("Data mitra tidak ditemukan.");
        }
        const currentPartner = partnerSnapshot.data();
        if (currentPartner.status !== "Aktif") {
          throw new Error("Mitra ini sudah tidak aktif.");
        }
        if (
          Number(currentPartner.occupied) >= Number(currentPartner.quota)
        ) {
          throw new Error("Kuota mitra ini sudah penuh.");
        }

        transaction.set(applicationRef, {
          studentUid,
          studentName,
          studentId,
          className,
          gender: studentGender,
          partnerId: partner.id,
          partnerName: partner.name,
          status: "Menunggu",
          createdAt: serverTimestamp(),
        });
      });
      await refreshData();
      setActiveTab("Pengajuan Saya");
      notify("success", `Pengajuan ke ${partner.name} berhasil dikirim.`);
    } catch (submitError) {
      if (
        submitError instanceof Error &&
        submitError.message === "Kuota mitra ini sudah penuh."
      ) {
        setQuotaFullPartnerName(partner.name);
        await refreshData();
      } else {
        notify("error", getPklErrorMessage(submitError));
      }
    } finally {
      setBusy(false);
    }
  };

  const cancelApplication = async (application: PklApplication) => {
    if (application.status !== "Menunggu") return;
    setBusy(true);
    setNotice(null);
    try {
      await updateDoc(
        doc(db, pklCollections.applications, application.id),
        { status: "Dibatalkan" },
      );
      await refreshData();
      notify("success", "Pengajuan berhasil dibatalkan.");
    } catch (cancelError) {
      notify("error", getPklErrorMessage(cancelError));
    } finally {
      setBusy(false);
    }
  };

  const saveJournal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeApplication) {
      notify("error", "Jurnal dapat diisi setelah pengajuan PKL disetujui.");
      return;
    }
    if (journalForm.date > today) {
      notify("error", "Tanggal jurnal tidak boleh melewati hari ini.");
      return;
    }
    if (!journalForm.activity.trim()) {
      notify("error", "Kegiatan harian wajib diisi.");
      return;
    }

    const existingJournal = journals.find(
      (journal) => journal.date === journalForm.date,
    );
    if (
      existingJournal &&
      existingJournal.status !== "Menunggu Verifikasi" &&
      existingJournal.status !== "Perlu Perbaikan"
    ) {
      notify("error", "Jurnal yang sudah diverifikasi tidak dapat diubah.");
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const journalRef = existingJournal
        ? doc(db, pklCollections.journals, existingJournal.id)
        : doc(collection(db, pklCollections.journals));
      const journalData = {
        studentUid,
        applicationId: activeApplication.id,
        studentName,
        className,
        date: journalForm.date,
        activity: journalForm.activity.trim(),
        obstacles: journalForm.obstacles.trim(),
        photoCaption: journalForm.photoCaption.trim(),
        status: "Menunggu Verifikasi",
        ...(existingJournal ? {} : { createdAt: serverTimestamp() }),
      };
      await setDoc(journalRef, journalData, { merge: Boolean(existingJournal) });
      await refreshData();
      setJournalForm({
        date: today,
        activity: "",
        obstacles: "",
        photoCaption: "",
      });
      notify("success", "Jurnal harian berhasil disimpan.");
    } catch (saveError) {
      notify("error", getPklErrorMessage(saveError));
    } finally {
      setBusy(false);
    }
  };

  const checkIn = async () => {
    if (!activeApplication) {
      notify("error", "Absensi tersedia setelah pengajuan PKL disetujui.");
      return;
    }
    const attendanceRef = doc(
      db,
      pklCollections.attendance,
      `${studentUid}_${today}`,
    );
    setBusy(true);
    setNotice(null);
    try {
      await setDoc(attendanceRef, {
        studentUid,
        applicationId: activeApplication.id,
        studentName,
        date: today,
        checkinAt: serverTimestamp(),
        checkoutAt: null,
      });
      await refreshData();
      notify("success", "Check-in berhasil dicatat.");
    } catch (checkinError) {
      notify("error", getPklErrorMessage(checkinError));
    } finally {
      setBusy(false);
    }
  };

  const checkOut = async () => {
    if (!todayAttendance || todayAttendance.checkoutAt) return;
    setBusy(true);
    setNotice(null);
    try {
      await updateDoc(
        doc(db, pklCollections.attendance, todayAttendance.id),
        { checkoutAt: serverTimestamp() },
      );
      await refreshData();
      notify("success", "Check-out berhasil dicatat.");
    } catch (checkoutError) {
      notify("error", getPklErrorMessage(checkoutError));
    } finally {
      setBusy(false);
    }
  };

  const journalForForm = journals.find(
    (journal) => journal.date === journalForm.date,
  );

  const openJournal = (journal: PklJournal) => {
    setJournalForm({
      date: journal.date,
      activity: journal.activity,
      obstacles: journal.obstacles,
      photoCaption: journal.photoCaption,
    });
    setActiveTab("Jurnal Harian");
  };

  const renderScoreCard = (
    title: string,
    assessorLabel: string,
    assessorName: string,
    score: number | null,
    details: readonly { label: string; value: number }[],
    onPreview: () => void,
  ) => (
    <article className={styles.scoreCard}>
      <div className={styles.scoreHeading}>
        <span className={styles.scoreIcon}>
          <Award aria-hidden="true" size={21} />
        </span>
        <div>
          <h2>{title}</h2>
          <p>
            {assessorLabel}: {assessorName || "Belum ditentukan"}
          </p>
        </div>
      </div>
      {score === null ? (
        <div className={styles.emptyScore}>
          <Clock3 aria-hidden="true" size={18} />
          <span>Nilai belum dimasukkan oleh pembimbing.</span>
        </div>
      ) : (
        <>
          <div className={styles.scoreList}>
            {details.map((item) => (
              <div className={styles.scoreRow} key={item.label}>
                <div className={styles.scoreRowHeading}>
                  <span>{item.label}</span>
                  <strong>{item.value}/100</strong>
                </div>
                <div className={styles.progressTrack}>
                  <span style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className={styles.finalScore}>
            <div>
              <small>Nilai akhir</small>
              <strong>{score}</strong>
            </div>
            <span>{getPklPredicate(score)}</span>
          </div>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onPreview}
          >
            <FileText aria-hidden="true" size={16} />
            Lihat {title === "Nilai Sertifikat" ? "sertifikat" : "rapor"}
          </button>
        </>
      )}
    </article>
  );

  return (
    <div className={styles.pkl}>
      <div className={styles.header}>

        <div className={styles.studentTag}>
          <span>{studentName.slice(0, 1).toUpperCase() || "S"}</span>
          <div>
            <strong>{studentName || "Siswa TKJ"}</strong>
            <small>
              {className || "Kelas belum diatur"}
              {studentId ? ` · NIS ${studentId}` : ""}
            </small>
          </div>
        </div>
      </div>

      <nav className={styles.tabs} aria-label="Menu PKL siswa">
        {tabs.map(({ label, icon: Icon }) => (
          <button
            type="button"
            key={label}
            aria-current={activeTab === label ? "page" : undefined}
            className={activeTab === label ? styles.activeTab : ""}
            onClick={() => {
              setActiveTab(label);
              setNotice(null);
            }}
          >
            <Icon aria-hidden="true" size={16} />
            {label}
            {label === "Pengajuan Saya" && pendingApplications.length > 0 ? (
              <span className={styles.tabCount}>
                {pendingApplications.length}
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      <label className={styles.mobileTabSelect}>
        Menu PKL
        <select
          value={activeTab}
          onChange={(event) => {
            const selectedTab = tabs.find(
              ({ label }) => label === event.currentTarget.value,
            );
            if (selectedTab) {
              setActiveTab(selectedTab.label);
              setNotice(null);
            }
          }}
        >
          {tabs.map(({ label }) => (
            <option key={label} value={label}>
              {label}
              {label === "Pengajuan Saya" && pendingApplications.length > 0
                ? ` (${pendingApplications.length})`
                : ""}
            </option>
          ))}
        </select>
      </label>

      {notice ? (
        <div
          className={`${styles.notice} ${
            notice.kind === "error" ? styles.noticeError : styles.noticeSuccess
          }`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.message}
        </div>
      ) : null}
      {error ? (
        <div className={styles.errorBanner} role="alert">
          {error}
          <button type="button" onClick={() => void refreshData()}>
            Coba lagi
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className={styles.loading} role="status">
          Memuat data PKL...
        </div>
      ) : (
        <>
          {activeTab === "Beranda" ? (
            <section className={styles.home}>
              <div className={styles.hero}>
                <div>
                  <p className={styles.heroEyebrow}>STATUS PRAKTIK</p>
                  <h3>
                    {activeApplication
                      ? `PKL di ${activeApplication.partnerName}`
                      : "Mulai perjalanan PKL-mu"}
                  </h3>
                  <p>
                    {activeApplication
                      ? "Pengajuanmu sudah disetujui. Catat kegiatan dan absensi secara berkala."
                      : pendingApplications.length > 0
                        ? "Pengajuanmu sedang ditinjau. Kamu bisa memantau statusnya di sini."
                        : "Temukan mitra yang sesuai dengan kompetensi TKJ dan ajukan PKL."}
                  </p>
                </div>
                <BriefcaseBusiness aria-hidden="true" size={42} />
              </div>

              <div className={styles.statGrid}>
                <article className={styles.statCard}>
                  <span className={styles.statIcon}>
                    <BriefcaseBusiness aria-hidden="true" size={19} />
                  </span>
                  <small>Pengajuan</small>
                  <strong>{applications.length}</strong>
                  <span>
                    {activeApplication
                      ? "1 penempatan disetujui"
                      : `${pendingApplications.length} menunggu`}
                  </span>
                </article>
                <article className={styles.statCard}>
                  <span className={styles.statIcon}>
                    <BookOpen aria-hidden="true" size={19} />
                  </span>
                  <small>Jurnal terverifikasi</small>
                  <strong>{verifiedJournals}</strong>
                  <span>dari {journals.length} jurnal tercatat</span>
                </article>
                <article className={styles.statCard}>
                  <span className={styles.statIcon}>
                    <Clock3 aria-hidden="true" size={19} />
                  </span>
                  <small>Absensi hari ini</small>
                  <strong>{todayAttendance ? "Hadir" : "—"}</strong>
                  <span>
                    {todayAttendance
                      ? `${formatPklTime(todayAttendance.checkinAt)} masuk`
                      : "Belum check-in"}
                  </span>
                </article>
                <article className={styles.statCard}>
                  <span className={styles.statIcon}>
                    <Award aria-hidden="true" size={19} />
                  </span>
                  <small>Nilai sertifikat</small>
                  <strong>{industryScore ?? "—"}</strong>
                  <span>
                    {industryScore === null
                      ? "Belum dinilai"
                      : getPklPredicate(industryScore)}
                  </span>
                </article>
              </div>

              <div className={styles.homeGrid}>
                <section className={styles.panel}>
                  <div className={styles.panelHeading}>
                    <div>
                      <p className={styles.eyebrow}>LANGKAH BERIKUTNYA</p>
                      <h3>Proses PKL</h3>
                    </div>
                  </div>
                  <ol className={styles.steps}>
                    {[
                      ["01", "Pilih mitra", "Temukan tempat praktik yang cocok."],
                      ["02", "Ajukan PKL", "Tunggu persetujuan pengelola."],
                      ["03", "Jurnal & absensi", "Catat aktivitas setelah disetujui."],
                      ["04", "Nilai akhir", "Pantau nilai sekolah dan industri."],
                    ].map(([number, title, description], index) => (
                      <li key={number}>
                        <span
                          className={
                            (activeApplication ? index < 3 : index < 1)
                              ? styles.stepDone
                              : ""
                          }
                        >
                          {activeApplication && index < 3 ? (
                            <CheckCircle2 aria-hidden="true" size={18} />
                          ) : (
                            number
                          )}
                        </span>
                        <div>
                          <strong>{title}</strong>
                          <small>{description}</small>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
                <section className={styles.panel}>
                  <div className={styles.panelHeading}>
                    <div>
                      <p className={styles.eyebrow}>AKTIVITAS TERBARU</p>
                      <h3>Jurnal terakhir</h3>
                    </div>
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={() => setActiveTab("Jurnal Harian")}
                    >
                      Buka jurnal
                    </button>
                  </div>
                  {journals.slice(0, 3).length > 0 ? (
                    <div className={styles.journalPreviewList}>
                      {journals.slice(0, 3).map((journal) => (
                        <button
                          type="button"
                          className={styles.journalPreview}
                          key={journal.id}
                          onClick={() => openJournal(journal)}
                        >
                          <span>{formatPklDate(journal.date)}</span>
                          <strong>{journal.activity}</strong>
                          <StatusBadge status={journal.status} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.emptyText}>
                      Jurnal yang kamu kirim akan muncul di sini.
                    </p>
                  )}
                </section>
              </div>
            </section>
          ) : null}

          {activeTab === "Cari Mitra" ? (
            <section>
              <div className={styles.sectionHeading}>
                <div>
                  <p className={styles.eyebrow}>TEMPAT PRAKTIK</p>
                  <h3>Mitra DU/DI</h3>
                  <p>Pilih mitra aktif dan cek kuota sebelum mengajukan.</p>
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
              </div>
              <div className={styles.filters} aria-label="Filter bidang">
                {["Semua", ...pklPartnerFields].map((field) => (
                  <button
                    type="button"
                    key={field}
                    className={fieldFilter === field ? styles.filterActive : ""}
                    onClick={() => setFieldFilter(field)}
                  >
                    {field}
                  </button>
                ))}
              </div>
              {filteredPartners.length > 0 ? (
                <div className={styles.partnerGrid}>
                  {filteredPartners.map((partner) => {
                    const remaining = Math.max(
                      0,
                      partner.quota - partner.occupied,
                    );
                    const applied = applications.some(
                      (application) =>
                        application.partnerId === partner.id &&
                        ["Menunggu", "Disetujui"].includes(application.status),
                    );
                    return (
                      <article className={styles.partnerCard} key={partner.id}>
                        <div className={styles.partnerIcon}>
                          <BriefcaseBusiness aria-hidden="true" size={21} />
                        </div>
                        <span className={styles.partnerField}>
                          {partner.field}
                        </span>
                        <h3>{partner.name}</h3>
                        <p>{partner.description || "Informasi mitra PKL."}</p>
                        <div className={styles.partnerMeta}>
                          <span>
                            <MapPin aria-hidden="true" size={14} />
                            {partner.city}
                          </span>
                          <span>
                            <Users aria-hidden="true" size={14} />
                            {remaining} dari {partner.quota} kuota tersedia
                          </span>
                        </div>
                        <div
                          className={styles.progressTrack}
                          aria-label={`${partner.occupied} dari ${partner.quota} kuota terisi`}
                        >
                          <span
                            style={{
                              width: `${
                                partner.quota > 0
                                  ? Math.min(
                                      100,
                                      (partner.occupied / partner.quota) * 100,
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          className={styles.primaryButton}
                          disabled={busy || applied || remaining === 0}
                          onClick={() => void applyToPartner(partner)}
                        >
                          <Send aria-hidden="true" size={15} />
                          {applied
                            ? "Sudah diajukan"
                            : remaining === 0
                              ? "Kuota penuh"
                              : "Ajukan PKL"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="Mitra belum tersedia"
                  description="Coba ubah pencarian atau kembali lagi saat mitra PKL sudah ditambahkan."
                />
              )}
            </section>
          ) : null}

          {activeTab === "Pengajuan Saya" ? (
            <section>
              <div className={styles.sectionHeading}>
                <div>
                  <p className={styles.eyebrow}>RIWAYAT PILIHAN</p>
                  <h3>Pengajuan PKL</h3>
                  <p>Status pengajuan diperbarui oleh pengelola PKL.</p>
                </div>
              </div>
              {applications.length > 0 ? (
                <div className={styles.applicationList}>
                  {applications.map((application) => (
                    <article
                      className={styles.applicationCard}
                      key={application.id}
                    >
                      <span className={styles.partnerIcon}>
                        <BriefcaseBusiness aria-hidden="true" size={20} />
                      </span>
                      <div className={styles.applicationInfo}>
                        <h4>{application.partnerName}</h4>
                        <p>
                          Diajukan{" "}
                          {application.createdAt
                            ? application.createdAt
                                .toDate()
                                .toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                })
                            : "baru saja"}
                        </p>
                      </div>
                      <StatusBadge status={application.status} />
                      {application.status === "Menunggu" ? (
                        <button
                          type="button"
                          className={styles.dangerButton}
                          disabled={busy}
                          onClick={() =>
                            void cancelApplication(application)
                          }
                        >
                          Batalkan
                        </button>
                      ) : null}
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Belum ada pengajuan"
                  description="Mitra yang kamu ajukan akan tercatat di halaman ini."
                  action={
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() => setActiveTab("Cari Mitra")}
                    >
                      Cari mitra
                    </button>
                  }
                />
              )}
            </section>
          ) : null}

          {activeTab === "Jurnal Harian" ? (
            <section>
              <div className={styles.sectionHeading}>
                <div>
                  <p className={styles.eyebrow}>CATATAN PRAKTIK</p>
                  <h3>Jurnal harian</h3>
                  <p>
                    Isi kegiatan dan kendala yang dialami selama praktik di
                    tempat PKL.
                  </p>
                </div>
              </div>
              {!activeApplication ? (
                <div className={styles.infoBanner}>
                  Jurnal dapat diisi setelah pengajuan PKL disetujui.
                </div>
              ) : null}
              <div className={styles.journalLayout}>
                <form className={styles.formCard} onSubmit={saveJournal}>
                  <h4>
                    {journalForForm
                      ? "Perbarui jurnal"
                      : "Tulis jurnal kegiatan"}
                  </h4>
                  <label>
                    Tanggal kegiatan
                    <input
                      type="date"
                      max={today}
                      value={journalForm.date}
                      onChange={(event) =>
                        setJournalForm((current) => ({
                          ...current,
                          date: event.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Kegiatan yang dilakukan
                    <textarea
                      rows={4}
                      value={journalForm.activity}
                      onChange={(event) =>
                        setJournalForm((current) => ({
                          ...current,
                          activity: event.target.value,
                        }))
                      }
                      placeholder="Ceritakan pekerjaan atau kompetensi yang dipraktikkan..."
                      maxLength={2000}
                      required
                    />
                  </label>
                  <label>
                    Kendala atau refleksi
                    <textarea
                      rows={3}
                      value={journalForm.obstacles}
                      onChange={(event) =>
                        setJournalForm((current) => ({
                          ...current,
                          obstacles: event.target.value,
                        }))
                      }
                      placeholder="Tuliskan kendala dan cara mengatasinya."
                      maxLength={1000}
                    />
                  </label>
                  <label>
                    Keterangan foto (opsional)
                    <input
                      type="text"
                      value={journalForm.photoCaption}
                      onChange={(event) =>
                        setJournalForm((current) => ({
                          ...current,
                          photoCaption: event.target.value,
                        }))
                      }
                      placeholder="Contoh: Dokumentasi pemasangan kabel"
                      maxLength={160}
                    />
                    <small>Unggah foto belum diaktifkan.</small>
                  </label>
                  {journalForForm &&
                  journalForForm.status === "Terverifikasi" ? (
                    <p className={styles.fieldHint}>
                      Jurnal ini sudah diverifikasi dan tidak bisa diubah.
                    </p>
                  ) : (
                    <button
                      type="submit"
                      className={styles.primaryButton}
                      disabled={busy || !activeApplication}
                    >
                      <BookOpen aria-hidden="true" size={16} />
                      {busy ? "Menyimpan..." : "Simpan jurnal"}
                    </button>
                  )}
                </form>

                <div className={styles.journalHistory}>
                  <div className={styles.panelHeading}>
                    <div>
                      <h4>Riwayat jurnal</h4>
                      <p>{journals.length} catatan tersimpan</p>
                    </div>
                  </div>
                  {journals.length > 0 ? (
                    journals.map((journal) => (
                      <article
                        className={styles.journalCard}
                        key={journal.id}
                      >
                        <div className={styles.journalCardHeading}>
                          <span>
                            <CalendarDays aria-hidden="true" size={14} />
                            {formatPklDate(journal.date)}
                          </span>
                          <StatusBadge status={journal.status} />
                        </div>
                        <p>{journal.activity}</p>
                        {journal.obstacles ? (
                          <small>
                            <strong>Kendala:</strong> {journal.obstacles}
                          </small>
                        ) : null}
                        {journal.photoCaption ? (
                          <small>
                            <strong>Dokumentasi:</strong> {journal.photoCaption}
                          </small>
                        ) : null}
                        {journal.status !== "Terverifikasi" ? (
                          <button
                            type="button"
                            className={styles.textButton}
                            onClick={() => openJournal(journal)}
                          >
                            Edit jurnal
                          </button>
                        ) : null}
                      </article>
                    ))
                  ) : (
                    <p className={styles.emptyText}>
                      Jurnal yang disimpan akan muncul di sini.
                    </p>
                  )}
                </div>
              </div>
            </section>
          ) : null}

          {activeTab === "Absensi" ? (
            <section>
              <div className={styles.sectionHeading}>
                <div>

                  <h3>Absensi PKL</h3>
                  <p>
                    Catat jam kedatangan dan kepulangan. Waktu dicatat saat
                    aksi dilakukan.
                  </p>
                </div>
              </div>
              <div className={styles.attendanceLayout}>
                <article className={styles.attendanceCard}>
                  <div className={styles.attendanceIcon}>
                    <Clock3 aria-hidden="true" size={25} />
                  </div>
                  <p className={styles.eyebrow}>HARI INI · {formatPklDate(today)}</p>
                  <h4>{activeApplication?.partnerName ?? "Penempatan belum aktif"}</h4>
                  <div className={styles.timeGrid}>
                    <div>
                      <small>Masuk</small>
                      <strong>
                        {formatPklTime(todayAttendance?.checkinAt)}
                      </strong>
                    </div>
                    <div>
                      <small>Pulang</small>
                      <strong>
                        {formatPklTime(todayAttendance?.checkoutAt)}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    disabled={busy || !activeApplication || Boolean(todayAttendance)}
                    onClick={() => void checkIn()}
                  >
                    {todayAttendance ? "Waktu Masuk Tercatat" : "Masuk"}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    disabled={
                      busy ||
                      !todayAttendance ||
                      Boolean(todayAttendance.checkoutAt)
                    }
                    onClick={() => void checkOut()}
                  >
                    {todayAttendance?.checkoutAt
                      ? "Waktu Pulang tercatat"
                      : "Pulang"}
                  </button>
                  {!activeApplication ? (
                    <small className={styles.fieldHint}>
                      Absensi tersedia setelah penempatan disetujui.
                    </small>
                  ) : null}
                </article>
                <section className={styles.historyCard}>
                  <div className={styles.panelHeading}>
                    <div>
                      <p className={styles.eyebrow}>REKAP</p>
                      <h4>Riwayat kehadiran</h4>
                    </div>
                    <span className={styles.historyCount}>
                      {attendance.length} hari
                    </span>
                  </div>
                  {attendance.length > 0 ? (
                    attendance.map((entry) => (
                      <div className={styles.attendanceRow} key={entry.id}>
                        <div>
                          <strong>{formatPklDate(entry.date)}</strong>
                          <small>
                            Masuk {formatPklTime(entry.checkinAt)} · Pulang{" "}
                            {formatPklTime(entry.checkoutAt)}
                          </small>
                        </div>
                        <span className={styles.presentBadge}>Hadir</span>
                      </div>
                    ))
                  ) : (
                    <p className={styles.emptyText}>
                      Absensi yang tercatat akan muncul di sini.
                    </p>
                  )}
                </section>
              </div>
            </section>
          ) : null}

          {activeTab === "Nilai & Sertifikat" ? (
            <section>
              <div className={styles.sectionHeading}>
                <div>
                  <p className={styles.eyebrow}>HASIL PEMBIMBINGAN</p>
                  <h3>Nilai PKL</h3>
                  <p>
                    Nilai industri digunakan untuk sertifikat; nilai sekolah
                    untuk rapor semester.
                  </p>
                </div>
              </div>
              <div className={styles.scoreGrid}>
                {renderScoreCard(
                  "Nilai Sertifikat",
                  "Pembimbing industri",
                  industryGrade?.assessorName ?? "",
                  industryScore,
                  industryGrade
                    ? [
                        {
                          label: "Keterampilan teknis",
                          value: industryGrade.technicalSkill,
                        },
                        {
                          label: "Disiplin & tanggung jawab",
                          value: industryGrade.disciplineResponsibility,
                        },
                        {
                          label: "Kerja sama & komunikasi",
                          value: industryGrade.teamworkCommunication,
                        },
                        {
                          label: "Kualitas hasil kerja",
                          value: industryGrade.workQuality,
                        },
                        {
                          label: "K3 & sikap kerja",
                          value: industryGrade.safetyAndAttitude,
                        },
                      ]
                    : [],
                  () => setPrintView("certificate"),
                )}
                {renderScoreCard(
                  "Nilai Rapor",
                  "Pembimbing sekolah",
                  schoolGrade?.assessorName ?? "",
                  schoolScore,
                  schoolGrade
                    ? [
                        {
                          label: "Kehadiran & jurnal",
                          value: schoolGrade.attendanceAndJournal,
                        },
                        {
                          label: "Kelengkapan laporan",
                          value: schoolGrade.reportCompleteness,
                        },
                        {
                          label: "Sikap & etika",
                          value: schoolGrade.attitudeAndEthics,
                        },
                        {
                          label: "Bimbingan & presentasi",
                          value: schoolGrade.guidanceAndPresentation,
                        },
                      ]
                    : [],
                  () => setPrintView("report"),
                )}
              </div>
              <p className={styles.scoreFootnote}>
                Nilai ditampilkan setelah pembimbing menyimpannya. Hubungi
                pembimbing jika ada data yang perlu dikoreksi.
              </p>
            </section>
          ) : null}
        </>
      )}

      {printView ? (
        <div className={styles.modalBackdrop}>
          <section
            className={styles.printPanel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pkl-print-title"
          >
            <div className={styles.printDocument}>
              <p className={styles.eyebrow}>TKJ SMKN 2 KOLAKA</p>
              <h2 id="pkl-print-title">
                {printView === "certificate"
                  ? "Sertifikat Praktik Kerja Lapangan"
                  : "Rekap Nilai Praktik Kerja Lapangan"}
              </h2>
              <p className={styles.printLead}>
                {printView === "certificate"
                  ? "Diberikan kepada"
                  : "Data peserta didik"}
              </p>
              <h3>{studentName || "Siswa TKJ"}</h3>
              <p>
                {className || "Kelas belum diatur"}
                {studentId ? ` · NIS ${studentId}` : ""}
              </p>
              <p>
                Mitra praktik:{" "}
                <strong>
                  {activeApplication?.partnerName ?? "Belum ada penempatan"}
                </strong>
              </p>
              {printView === "certificate" && industryGrade && industryScore !== null ? (
                <>
                  <p>
                    Telah mengikuti Praktik Kerja Lapangan dengan nilai
                    sertifikat <strong>{industryScore}</strong> (
                    {getPklPredicate(industryScore)}).
                  </p>
                  <p>Pembimbing industri: {industryGrade.assessorName}</p>
                  <p>
                    Draf pratinjau. Dokumen belum sah sebagai sertifikat
                    sebelum diverifikasi dan disahkan oleh sekolah.
                  </p>
                </>
              ) : null}
              {printView === "report" && schoolGrade && schoolScore !== null ? (
                <>
                  <p>
                    Nilai akhir rapor PKL: <strong>{schoolScore}</strong> (
                    {getPklPredicate(schoolScore)}).
                  </p>
                  <p>Pembimbing sekolah: {schoolGrade.assessorName}</p>
                </>
              ) : null}
              <p className={styles.printDate}>
                Dicetak {new Date().toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setPrintView(null)}
              >
                Tutup
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => window.print()}
              >
                <Download aria-hidden="true" size={16} />
                Cetak / simpan PDF
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {quotaFullPartnerName ? (
        <div className={styles.modalBackdrop}>
          <section
            className={styles.quotaDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pkl-quota-title"
            aria-describedby="pkl-quota-description"
          >
            <span className={styles.quotaIcon}>
              <AlertTriangle aria-hidden="true" size={24} />
            </span>
            <h2 id="pkl-quota-title">Kuota mitra sudah penuh</h2>
            <p id="pkl-quota-description">
              Kuota PKL di <strong>{quotaFullPartnerName}</strong> telah
              terpenuhi. Silakan pilih mitra lain yang masih tersedia.
            </p>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => setQuotaFullPartnerName(null)}
            >
              Mengerti
            </button>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusClass =
    status === "Disetujui" || status === "Terverifikasi"
      ? styles.badgeSuccess
      : status === "Ditolak" || status === "Perlu Perbaikan"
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
        <BriefcaseBusiness aria-hidden="true" size={22} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
