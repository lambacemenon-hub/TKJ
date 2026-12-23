import {
  BriefcaseBusiness,
  GraduationCap,
  Rocket,
} from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

const pathIcons = [BriefcaseBusiness, GraduationCap, Rocket];

export function CareerProspects() {
  const career = siteData.careerProspects;

  return (
    <section
      id="career"
      aria-labelledby="career-title"
      className="bg-white py-24 sm:py-28 lg:py-32"
    >
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#2C7873]">
            {career.eyebrow}
          </p>
          <h2
            id="career-title"
            className="mt-4 text-3xl font-semibold leading-tight text-[#021C1E] sm:text-4xl lg:text-5xl"
          >
            {career.title}
          </h2>
          <p className="mt-5 text-base leading-7 text-[#021C1E]/70 sm:text-lg">
            {career.description}
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {career.paths.map((path, index) => {
            const Icon = pathIcons[index] ?? BriefcaseBusiness;
            const pathId = `career-path-${index}`;

            return (
              <article
                key={path.title}
                aria-labelledby={pathId}
                className="rounded-[2rem] border border-[#004445]/10 bg-[#F6F8F8] p-7 transition hover:-translate-y-1 hover:border-[#6FB98F] hover:shadow-[0_18px_45px_rgba(2,28,30,0.12)] sm:p-8"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#004445] text-[#6FB98F]">
                  <Icon aria-hidden="true" size={26} />
                </div>
                <h3
                  id={pathId}
                  className="mt-6 text-2xl font-semibold text-[#021C1E]"
                >
                  {path.title}
                </h3>
                <p className="mt-3 leading-7 text-[#021C1E]/65">
                  {path.description}
                </p>
                <ul className="mt-6 space-y-3">
                  {path.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-sm font-medium leading-6 text-[#021C1E]/80"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#6FB98F]"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
