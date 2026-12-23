import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section
      id="home"
      className={`${styles.hero} relative overflow-hidden pb-16 pt-16 sm:pb-28 sm:pt-24 lg:min-h-[700px] lg:pb-20 lg:pt-24`}
    >
      <Image
        src="/hero.jpeg"
        alt="Siswa Jurusan Teknik Komputer dan Jaringan SMKN 2 Kolaka"
        width={2506}
        height={1600}
        sizes="100vw"
        className={styles.backgroundImage}
        priority
      />
      <div
        aria-hidden="true"
        className="absolute -right-24 top-20 h-[460px] w-[460px] rounded-full bg-[#F6F8F8]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -left-28 bottom-0 h-[360px] w-[360px] rounded-full bg-[#004445]/25 blur-3xl"
      />

      <Container className="relative z-10">
        <div className="max-w-4xl">
            <h1 className="hidden font-black leading-[1.02] tracking-tight text-[#021C1E] drop-shadow-[0_3px_12px_rgba(246,248,248,0.45)] sm:block sm:mt-8 sm:text-left sm:text-6xl lg:text-5xl xl:text-6xl">
              {siteData.hero.title.map((line, index) => (
                <span
                  key={line}
                  className={`block ${index === 0 ? "text-[#FFE89A]" : index === 1 ? "text-[#004445] drop-shadow-[0_2px_10px_rgba(246,248,248,0.35)]" : "text-[#F6F8F8] drop-shadow-[0_3px_14px_rgba(2,28,30,0.45)] lg:text-4xl xl:text-5xl"}`}
                >
                  {line}
                </span>
              ))}
            </h1>

            <p className={`${styles.description} hidden sm:block sm:mt-7 sm:max-w-2xl sm:text-left sm:text-lg sm:leading-8 lg:text-lg xl:text-xl`}>
              {siteData.hero.description}
            </p>

            <div className={`${styles.mobileSequence} sm:hidden`}>
              <p
                aria-hidden="true"
                className={`${styles.mobileIntroTitle} absolute inset-0 flex flex-col items-center justify-center text-center text-[1.32rem] font-black leading-[1.02] tracking-tight text-[#021C1E]`}
              >
                <span className="block w-full text-[#021C1E]">Selamat Datang</span>
                <span className="block w-full text-[#004445]">di Portal TKJ</span>
                <span className="block w-full text-[#F6F8F8]">SMKN 2 Kolaka</span>
              </p>

              <p
                className={`${styles.mobileDescription} ${styles.description} absolute inset-0 flex items-center justify-center text-center text-[0.6rem] font-black leading-4`}
              >
                {siteData.hero.description}
              </p>

              <h1
                className={`${styles.mobileFinalTitle} absolute inset-0 flex flex-col items-center justify-center text-center text-[1.32rem] font-black leading-[1.02] tracking-tight text-[#021C1E]`}
              >
                {siteData.hero.title.map((line, index) => (
                  <span
                    key={line}
                    className={`block w-full ${index === 1 ? "text-[#004445]" : index === 2 ? "text-[#F6F8F8]" : ""}`}
                  >
                    {line}
                  </span>
                ))}
              </h1>
            </div>

            <div className="mt-0 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:gap-4 lg:mt-8">
              <a
                href={siteData.hero.primaryHref}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#021C1E] px-5 py-3 text-xs font-bold text-[#F6F8F8] shadow-[0_12px_30px_rgba(2,28,30,0.22)] transition hover:bg-[#004445] sm:w-auto sm:px-7 sm:py-4 sm:text-sm"
              >
                {siteData.hero.primaryCta}
                <ArrowRight aria-hidden="true" size={18} />
              </a>
              <a
                href={siteData.hero.secondaryHref}
                className="inline-flex w-full items-center justify-center rounded-full border border-[#021C1E]/40 bg-[#F6F8F8]/35 px-5 py-3 text-xs font-bold text-[#021C1E] shadow-[0_8px_24px_rgba(2,28,30,0.12)] backdrop-blur-sm transition hover:border-[#021C1E] hover:bg-[#F6F8F8]/55 sm:w-auto sm:px-7 sm:py-4 sm:text-sm"
              >
                {siteData.hero.secondaryCta}
              </a>
            </div>
        </div>
      </Container>
    </section>
  );
}
