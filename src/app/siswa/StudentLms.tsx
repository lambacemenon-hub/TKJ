"use client";

import { type FormEvent, useEffect, useState } from "react";
import { lmsCourses } from "@/lib/lms/courses";
import styles from "./StudentLms.module.css";

const knownLessonIds = new Set(
  lmsCourses.flatMap((course) => course.lessons.map((lesson) => lesson.id)),
);

type QuizFeedback = {
  kind: "success" | "error";
  message: string;
};

export function StudentLms({ studentId }: { studentId: string }) {
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<QuizFeedback | null>(null);
  const [storageError, setStorageError] = useState("");
  const [isProgressLoaded, setIsProgressLoaded] = useState(false);

  const storageKey = `tkj-lms-progress:${studentId}`;
  const selectedCourse = lmsCourses.find(
    (course) => course.id === selectedCourseId,
  );
  const selectedLesson = selectedCourse?.lessons.find(
    (lesson) => lesson.id === selectedLessonId,
  );

  useEffect(() => {
    let active = true;
    const loadProgress = async () => {
      await Promise.resolve();
      if (!active) {
        return;
      }

      try {
        const savedProgress = window.localStorage.getItem(storageKey);
        if (savedProgress) {
          const parsedProgress: unknown = JSON.parse(savedProgress);
          if (
            !Array.isArray(parsedProgress) ||
            !parsedProgress.every((lessonId) => typeof lessonId === "string")
          ) {
            throw new Error("Format progres tidak valid.");
          }

          setCompletedLessonIds(
            [...new Set(parsedProgress)].filter((lessonId) =>
              knownLessonIds.has(lessonId),
            ),
          );
        }
      } catch {
        setStorageError(
          "Progres lokal gagal dimuat. Browser tidak dapat membaca data belajar yang tersimpan.",
        );
      } finally {
        setIsProgressLoaded(true);
      }
    };
    void loadProgress();
    return () => {
      active = false;
    };
  }, [storageKey]);

  const markLessonComplete = (lessonId: string) => {
    if (!isProgressLoaded || completedLessonIds.includes(lessonId)) {
      return;
    }

    const nextProgress = [...completedLessonIds, lessonId];
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextProgress));
      setCompletedLessonIds(nextProgress);
      setStorageError("");
    } catch {
      setStorageError(
        "Progres tidak dapat disimpan di browser ini. Materi selesai hanya tercatat selama halaman tetap terbuka.",
      );
    }
  };

  const openLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setSelectedOption(null);
    setQuizFeedback(null);
  };

  const handleQuizSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedLesson || selectedOption === null) {
      setQuizFeedback({
        kind: "error",
        message: "Pilih satu jawaban sebelum memeriksa kuis.",
      });
      return;
    }

    if (selectedOption === selectedLesson.quiz.answerIndex) {
      setQuizFeedback({
        kind: "success",
        message: `Jawaban benar. ${selectedLesson.quiz.explanation}`,
      });
      markLessonComplete(selectedLesson.id);
      return;
    }

    setQuizFeedback({
      kind: "error",
      message: `Belum tepat. ${selectedLesson.quiz.explanation}`,
    });
  };

  if (!selectedCourse) {
    return (
      <div className={styles.lms}>
        <div className={styles.lmsHeader}>
          <p className={styles.eyebrow}>Belajar mandiri</p>
          <h3 className={styles.heading}>Kursus tersedia</h3>
          <p className={styles.description}>
            Pilih kursus untuk melihat materi, tujuan belajar, dan kuis
            formatif.
          </p>
        </div>
        {storageError ? (
          <p className={styles.errorNotice} role="status">
            {storageError}
          </p>
        ) : null}
        <div className={styles.courseGrid}>
          {lmsCourses.map((course) => {
            const completedCount = course.lessons.filter((lesson) =>
              completedLessonIds.includes(lesson.id),
            ).length;
            const progressPercent = Math.round(
              (completedCount / course.lessons.length) * 100,
            );

            return (
              <article className={styles.courseCard} key={course.id}>
                <div className={styles.courseMeta}>
                  <span className={styles.phaseBadge}>{course.phase}</span>
                  <span className={styles.courseCode}>{course.code}</span>
                </div>
                <h4 className={styles.courseTitle}>{course.title}</h4>
                <p className={styles.courseSummary}>{course.summary}</p>
                <p className={styles.progressLabel}>
                  {isProgressLoaded
                    ? `${completedCount} dari ${course.lessons.length} materi selesai`
                    : "Memuat progres belajar..."}
                </p>
                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-label={`Progres ${course.title}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPercent}
                >
                  <span style={{ width: `${progressPercent}%` }} />
                </div>
                <button
                  className={styles.primaryButton}
                  type="button"
                  onClick={() => setSelectedCourseId(course.id)}
                >
                  Lihat materi
                </button>
              </article>
            );
          })}
        </div>
        <p className={styles.localProgressNote}>
          Progres saat ini disimpan di browser ini untuk akun siswa yang masuk.
          Progres belum tersinkron ke perangkat lain.
        </p>
      </div>
    );
  }

  if (selectedLesson) {
    return (
      <div className={styles.lms}>
        <button
          className={styles.backButton}
          type="button"
          onClick={() => {
            setSelectedLessonId(null);
            setSelectedOption(null);
            setQuizFeedback(null);
          }}
        >
          Kembali ke daftar materi
        </button>
        <div className={styles.lessonHeader}>
          <p className={styles.eyebrow}>
            {selectedCourse.phase} - {selectedCourse.code}
          </p>
          <h3 className={styles.lessonTitle}>{selectedLesson.title}</h3>
          <p className={styles.description}>
            Perkiraan waktu belajar: {selectedLesson.estimatedMinutes} menit
          </p>
        </div>

        <div className={styles.lessonContent}>
          {selectedLesson.sections.map((section) => (
            <section className={styles.contentSection} key={section.heading}>
              <h4>{section.heading}</h4>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.points ? (
                <ul>
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        <form className={styles.quiz} onSubmit={handleQuizSubmit}>
          <fieldset>
            <legend>Kuis formatif</legend>
            <p>{selectedLesson.quiz.question}</p>
            <div className={styles.options}>
              {selectedLesson.quiz.options.map((option, index) => (
                <label className={styles.option} key={option}>
                  <input
                    type="radio"
                    name={`quiz-${selectedLesson.id}`}
                    value={index}
                    checked={selectedOption === index}
                    disabled={!isProgressLoaded}
                    onChange={() => {
                      setSelectedOption(index);
                      setQuizFeedback(null);
                    }}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <button
            className={styles.primaryButton}
            type="submit"
            disabled={!isProgressLoaded}
          >
            Periksa jawaban
          </button>
          {quizFeedback ? (
            <p
              className={
                quizFeedback.kind === "success"
                  ? styles.successNotice
                  : styles.errorNotice
              }
              role="status"
            >
              {quizFeedback.message}
            </p>
          ) : null}
        </form>

        <button
          className={styles.completeButton}
          type="button"
          disabled={
            !isProgressLoaded ||
            completedLessonIds.includes(selectedLesson.id)
          }
          onClick={() => markLessonComplete(selectedLesson.id)}
        >
          {completedLessonIds.includes(selectedLesson.id)
            ? "Materi sudah ditandai selesai"
            : "Tandai materi selesai"}
        </button>
        {storageError ? (
          <p className={styles.errorNotice} role="status">
            {storageError}
          </p>
        ) : null}
        <p className={styles.localProgressNote}>
          Pemetaan kompetensi adalah rancangan belajar lokal dan perlu
          divalidasi pendidik sebelum digunakan sebagai rubrik asesmen.
        </p>
      </div>
    );
  }

  const completedCount = selectedCourse.lessons.filter((lesson) =>
    completedLessonIds.includes(lesson.id),
  ).length;
  const progressPercent = Math.round(
    (completedCount / selectedCourse.lessons.length) * 100,
  );

  return (
    <div className={styles.lms}>
      <button
        className={styles.backButton}
        type="button"
        onClick={() => setSelectedCourseId(null)}
      >
        Kembali ke kursus
      </button>
      <div className={styles.lessonHeader}>
        <p className={styles.eyebrow}>
          {selectedCourse.phase} - {selectedCourse.code}
        </p>
        <h3 className={styles.heading}>{selectedCourse.title}</h3>
        <p className={styles.description}>{selectedCourse.summary}</p>
      </div>
      <section className={styles.outcomes}>
        <h4>Tujuan belajar</h4>
        <ul>
          {selectedCourse.competencies.map((competency) => (
            <li key={competency}>{competency}</li>
          ))}
        </ul>
      </section>
      <div className={styles.courseProgress}>
        <span className={styles.progressLabel}>
          {completedCount} dari {selectedCourse.lessons.length} materi selesai
        </span>
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-label={`Progres ${selectedCourse.title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
        >
          <span style={{ width: `${progressPercent}%` }} />
        </div>
      </div>
      <ol className={styles.lessonList}>
        {selectedCourse.lessons.map((lesson, index) => {
          const isComplete = completedLessonIds.includes(lesson.id);
          return (
            <li key={lesson.id}>
              <button
                className={styles.lessonButton}
                type="button"
                onClick={() => openLesson(lesson.id)}
              >
                <span className={styles.lessonNumber}>{index + 1}</span>
                <span className={styles.lessonText}>
                  <strong>{lesson.title}</strong>
                  <small>{lesson.estimatedMinutes} menit - Materi dan kuis</small>
                </span>
                <span
                  className={
                    isComplete ? styles.completeStatus : styles.pendingStatus
                  }
                >
                  {isComplete ? "Selesai" : "Belum selesai"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className={styles.localProgressNote}>
        Progres disimpan di browser ini dan belum tersinkron ke perangkat lain.
      </p>
    </div>
  );
}
