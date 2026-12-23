import {
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

export function Certification() {
  const certification = siteData.certification;

  return (
    <section
      id="certification"
      aria-labelledby="certification-title"
      className="bg-[#F6F8F8] py-24 sm:py-28 lg:py-32"
    >
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#2C7873]">
              {certification.eyebrow}
            </p>
            <h2
              id="certification-title"
              className="mt-4 max-w-2xl text-3xl font-semibold leading-tight text-[#021C1E] sm:text-4xl lg:text-5xl"
            >
              {certification.title}
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[#021C1E]/70 sm:text-lg">
              {certification.description}
            </p>
            <a
              href={certification.portalHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${certification.portalLabel} - membuka tab baru`}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#021C1E] px-6 py-3 text-sm font-bold text-[#F6F8F8] transition hover:bg-[#004445]"
            >
              {certification.portalLabel}
              <ExternalLink aria-hidden="true" size={18} />
            </a>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] bg-[#004445] p-7 text-white sm:p-9">
            <div
              aria-hidden="true"
              className="absolute -right-14 -top-14 h-40 w-40 rounded-full bg-[#6FB98F]/25 blur-2xl"
            />
            <div className="relative">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6FB98F] text-[#021C1E]">
                <BadgeCheck aria-hidden="true" size={28} />
              </div>
              <h3 className="mt-6 text-2xl font-semibold">
                Keunggulan Sertifikasi
              </h3>
              <ul className="mt-6 space-y-4">
                {certification.points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2
                      aria-hidden="true"
                      size={20}
                      className="mt-0.5 shrink-0 text-[#6FB98F]"
                    />
                    <span className="text-sm leading-6 text-white/75 sm:text-base">
                      {point}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
