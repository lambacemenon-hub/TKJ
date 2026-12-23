"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import styles from "./PhotoCarousel.module.css";

const photos = [
  { src: "/gallery-1.jpg", alt: "Perangkat elektronik dan rangkaian teknologi" },
  { src: "/gallery-2.jpg", alt: "Ruang server dan perangkat jaringan" },
  { src: "/gallery-3.jpg", alt: "Aktivitas pembelajaran teknologi digital" },
  { src: "/gallery-4.jpg", alt: "Suasana ruang kerja teknologi" },
  { src: "/gallery-5.jpg", alt: "Pengembangan perangkat digital" },
  { src: "/gallery-6.jpg", alt: "Kolaborasi tim teknologi" },
  { src: "/gallery-7.jpg", alt: "Diskusi pengembangan proyek" },
  { src: "/gallery-8.jpg", alt: "Penggunaan komputer dan perangkat digital" },
  { src: "/gallery-9.jpg", alt: "Kode program pada layar komputer" },
  { src: "/gallery-10.jpg", alt: "Laptop untuk kegiatan teknologi dan pembelajaran" },
];

type Photo = (typeof photos)[number];

export function PhotoCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    if (isPaused || selectedPhoto) return;

    const timer = window.setInterval(() => {
      setCurrentIndex((index) => (index + 1) % photos.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isPaused, selectedPhoto]);

  useEffect(() => {
    if (!selectedPhoto) return;

    const closeTimer = window.setTimeout(() => setSelectedPhoto(null), 4000);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedPhoto(null);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(closeTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedPhoto]);

  const showPrevious = () => {
    setCurrentIndex((index) => (index - 1 + photos.length) % photos.length);
  };

  const showNext = () => {
    setCurrentIndex((index) => (index + 1) % photos.length);
  };

  const visiblePhotos = Array.from({ length: 5 }, (_, offset) => {
    const photoIndex = (currentIndex + offset) % photos.length;
    return { photo: photos[photoIndex], photoIndex };
  });

  return (
    <div
      className="relative"
      role="region"
      aria-label="Galeri kegiatan Jurusan TKJ"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className={styles.mosaic}>
        {visiblePhotos.map(({ photo, photoIndex }, frameIndex) => (
          <button
            key={`${photo.src}-${currentIndex}`}
            type="button"
            onClick={() => setSelectedPhoto(photo)}
            aria-label={`Perbesar foto ${photoIndex + 1}: ${photo.alt}`}
            className={`${styles.frame} ${styles[`frame${frameIndex + 1}`]}`}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              width={1600}
              height={900}
              sizes={
                frameIndex === 0
                  ? "(max-width: 768px) 100vw, 58vw"
                  : "(max-width: 768px) 50vw, 42vw"
              }
              className={styles.image}
              priority={photoIndex === 0}
            />
            <span className={styles.frameOverlay} aria-hidden="true" />
            <span className={styles.frameLabel}>{photo.alt}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={showPrevious}
          aria-label="Foto sebelumnya"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#021C1E]/25 bg-white text-[#021C1E] shadow-sm transition hover:bg-[#021C1E] hover:text-white sm:h-11 sm:w-11"
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
        </button>
        <span className="text-sm font-bold text-[#021C1E]">
          {currentIndex + 1} / {photos.length}
        </span>
        <button
          type="button"
          onClick={showNext}
          aria-label="Foto berikutnya"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#021C1E]/25 bg-white text-[#021C1E] shadow-sm transition hover:bg-[#021C1E] hover:text-white sm:h-11 sm:w-11"
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
        </button>
      </div>

      {selectedPhoto ? (
        <div
          className={styles.lightbox}
          role="dialog"
          aria-modal="true"
          aria-label={`Foto diperbesar: ${selectedPhoto.alt}`}
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Tutup foto"
            className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-[#021C1E]/60 text-white backdrop-blur-sm transition hover:bg-white hover:text-[#021C1E] sm:right-7 sm:top-7"
          >
            <X aria-hidden="true" size={24} />
          </button>
          <div className={styles.lightboxContent} onClick={(event) => event.stopPropagation()}>
            <Image
              src={selectedPhoto.src}
              alt={selectedPhoto.alt}
              width={1600}
              height={900}
              sizes="100vw"
              className={styles.lightboxImage}
              priority
            />
            <p className={styles.lightboxCaption}>{selectedPhoto.alt}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
