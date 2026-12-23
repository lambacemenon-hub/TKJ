import { Container } from "@/components/ui/Container";
import { PhotoCarousel } from "./PhotoCarousel";
import styles from "./Stats.module.css";

export function Stats() {
  return (
    <section
      id="about"
      className={`${styles.section} rounded-b-[25px] bg-[#6FB98F] py-10 sm:py-12`}
    >
      <Container>
        <div className="mb-7 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#021C1E]/70">
            Dokumentasi Jurusan
          </p>
          <h2 className="mt-3 text-3xl font-black text-[#021C1E] sm:text-4xl">
            Galeri TKJ SMKN 2 Kolaka
          </h2>
        </div>
        <PhotoCarousel />
      </Container>
    </section>
  );
}
