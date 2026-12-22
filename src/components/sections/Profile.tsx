import { CheckCircle2, Cpu, Network, ServerCog } from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

export function Profile() {
  return (
    <section id="profile" className="bg-white py-24 sm:py-28 lg:py-32">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-[1fr_0.92fr] lg:gap-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#0B7A75]">
              {siteData.profile.eyebrow}
            </p>
            <h2 className="mt-4 max-w-xl text-4xl font-semibold leading-tight text-[#061D33] sm:text-5xl">
              {siteData.profile.title}
            </h2>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#64748B]">
              {siteData.profile.description}
            </p>

            <div className="mt-9 grid gap-4 sm:grid-cols-2">
              {siteData.profile.features.map((feature) => (
                <div key={feature} className="flex items-start gap-3">
                  <CheckCircle2
                    aria-hidden="true"
                    size={20}
                    className="mt-0.5 shrink-0 text-[#0B7A75]"
                  />
                  <p className="text-sm font-medium leading-6 text-[#334155]">{feature}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] bg-[#061D33] p-7 sm:p-9">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#18B8A5]/20 blur-2xl"
            />
            <div className="relative">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2CD62] text-[#061D33]">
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
                    className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center"
                  >
                    <Icon aria-hidden="true" className="mx-auto text-[#18B8A5]" size={22} />
                    <p className="mt-3 text-xs font-semibold text-white/75">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
