import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Network,
  ServerCog,
} from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

export function Profile() {
  return (
    <section id="profile" className="bg-white py-24 sm:py-28 lg:py-32">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-[1fr_0.92fr] lg:gap-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#2C7873]">
              {siteData.profile.eyebrow}
            </p>
            <h2 className="mt-4 max-w-xl text-center text-4xl font-semibold leading-tight text-[#021C1E] sm:text-left sm:text-5xl">
              {siteData.profile.title}
            </h2>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#021C1E]/70">
              {siteData.profile.description}
            </p>

            <div className="mt-9 grid gap-4 sm:grid-cols-2">
              {siteData.profile.features.map((feature) => (
                <div key={feature} className="flex items-start gap-3">
                  <CheckCircle2
                    aria-hidden="true"
                    size={20}
                    className="mt-0.5 shrink-0 text-[#2C7873]"
                  />
                  <p className="text-sm font-medium leading-6 text-[#021C1E]/80">{feature}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] bg-[#004445] p-7 sm:p-9">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#6FB98F]/30 blur-2xl"
            />
            <div className="relative">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6FB98F] text-[#021C1E]">
                <Network aria-hidden="true" size={28} />
              </div>
              <h3 className="mt-6 text-2xl font-semibold text-white">
                {siteData.profile.focusTitle}
              </h3>
              <p className="mt-3 leading-7 text-white/60">
                {siteData.profile.focusDescription}
              </p>

              <div className="mt-8 grid grid-cols-3 gap-3">
                {[
                  { icon: Cpu, label: "Hardware" },
                  { icon: Network, label: "Network" },
                  { icon: ServerCog, label: "Server" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex min-h-[92px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 p-3 text-center sm:min-h-0 sm:p-4"
                  >
                    <Icon aria-hidden="true" className="text-[#6FB98F]" size={22} />
                    <p className="mt-2 text-xs font-semibold text-white/75 sm:mt-3">{label}</p>
                  </div>
                ))}
              </div>

              <Link
                href="/profil"
                aria-label="Pelajari lebih lanjut tentang Profil Jurusan TKJ"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#6FB98F] px-5 py-3 text-sm font-bold text-[#021C1E] transition hover:bg-[#F6F8F8]"
              >
                Pelajari Lebih Lanjut
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
