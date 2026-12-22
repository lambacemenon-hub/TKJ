import Image from "next/image";
import { ArrowRight, Network, ShieldCheck, Sparkles } from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

export function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#061D33] pb-24 pt-36 sm:pb-28 sm:pt-40 lg:min-h-[820px] lg:pb-32 lg:pt-44"
    >
      <div
        aria-hidden="true"
        className="absolute -right-24 top-20 h-[460px] w-[460px] rounded-full bg-[#18B8A5]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -left-28 bottom-0 h-[360px] w-[360px] rounded-full bg-[#F2CD62]/10 blur-3xl"
      />

      <Container className="relative">
        <div className="grid items-center gap-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F2CD62]">
              <Sparkles aria-hidden="true" size={15} />
              {siteData.hero.eyebrow}
            </div>

            <h1 className="mt-8 text-5xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {siteData.hero.title.map((line, index) => (
                <span
                  key={line}
                  className={`block ${index === 1 ? "text-[#18B8A5]" : index === 2 ? "text-[#F2CD62]" : ""}`}
                >
                  {line}
                </span>
              ))}
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-white/65 sm:text-xl">
              {siteData.hero.description}
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <a
                href={siteData.hero.primaryHref}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F2CD62] px-7 py-4 text-sm font-semibold text-[#061D33] transition hover:bg-white sm:w-auto"
              >
                {siteData.hero.primaryCta}
                <ArrowRight aria-hidden="true" size={18} />
              </a>
              <a
                href={siteData.hero.secondaryHref}
                className="inline-flex w-full items-center justify-center rounded-full border border-white/20 bg-white/5 px-7 py-4 text-sm font-semibold text-white transition hover:border-[#18B8A5] hover:bg-[#18B8A5]/10 sm:w-auto"
              >
                {siteData.hero.secondaryCta}
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[520px]">
            <div
              aria-hidden="true"
              className="absolute inset-10 rounded-full border border-[#18B8A5]/30 animate-pulse-slow"
            />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-white/[0.07] p-5 shadow-[0_30px_90px_rgba(0,0,0,0.35)] backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">Portal Jurusan</p>
                  <p className="mt-1 font-semibold text-white">TKJ Digital Hub</p>
                </div>
                <span className="h-3 w-3 rounded-full bg-[#18B8A5] shadow-[0_0_18px_#18B8A5]" />
              </div>

              <div className="grid grid-cols-[0.72fr_1.28fr] gap-4 pt-5">
                <div className="flex flex-col items-center justify-center rounded-2xl bg-[#061D33]/70 p-5">
                  <Image
                    src="/tkj-logo.png"
                    alt="Logo Jurusan TKJ"
                    width={180}
                    height={180}
                    className="h-36 w-36 rounded-full object-cover"
                    priority
                  />
                  <p className="mt-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#F2CD62]">
                    SMKN 2 Kolaka
                  </p>
                </div>

                <div className="grid gap-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <Network aria-hidden="true" className="text-[#18B8A5]" size={22} />
                    <p className="mt-3 text-sm font-semibold text-white">Infrastruktur Jaringan</p>
                    <p className="mt-1 text-xs leading-5 text-white/45">Konfigurasi, layanan, dan keamanan</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <ShieldCheck aria-hidden="true" className="text-[#F2CD62]" size={22} />
                    <p className="mt-3 text-sm font-semibold text-white">Kompetensi Terukur</p>
                    <p className="mt-1 text-xs leading-5 text-white/45">Pembelajaran dan uji keahlian</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
