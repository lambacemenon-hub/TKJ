import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Database,
} from "lucide-react";
import type { ServiceCardProps, ServiceIconName } from "@/types";

const headerColors = [
  "bg-[linear-gradient(45deg,#6FB98F,#2C7873)] text-[#021C1E]",
  "bg-[linear-gradient(45deg,#004445,#2C7873)] text-white",
  "bg-[linear-gradient(45deg,#2C7873,#6FB98F)] text-[#021C1E]",
  "bg-[linear-gradient(45deg,#021C1E,#004445)] text-white",
];

const icons: Record<ServiceIconName, typeof Database> = {
  Database,
  BookOpen,
  BriefcaseBusiness,
  Award,
};

export function ServiceCard({ service, index }: ServiceCardProps) {
  const Icon = icons[service.icon];
  const colorIndex = index % headerColors.length;

  return (
    <a
      href={service.href}
      className="group overflow-hidden rounded-[20px] border border-[#6FB98F]/40 bg-[#F6F8F8] transition duration-300 hover:-translate-y-2 hover:border-[#6FB98F] hover:shadow-[0_22px_55px_rgba(2,28,30,0.16)] sm:rounded-3xl"
    >
      <div
        className={`flex min-h-[78px] items-center justify-between gap-2 px-3 py-3 sm:min-h-0 sm:px-7 sm:py-5 ${headerColors[colorIndex]}`}
      >
        <h3 className="max-w-[115px] text-sm font-black leading-[1.05] sm:max-w-[190px] sm:text-2xl">
          {service.title}
        </h3>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-current/20 bg-white/15 sm:h-12 sm:w-12 sm:rounded-[15px]">
          <Icon aria-hidden="true" className="h-4 w-4 sm:h-6 sm:w-6" strokeWidth={1.8} />
        </div>
      </div>

      <div className="p-3 sm:p-8">
        <p className="line-clamp-3 text-[11px] leading-4 text-[#021C1E]/70 sm:line-clamp-none sm:text-base sm:leading-7">
          {service.description}
        </p>
        <span className="mt-3 inline-flex items-center text-[11px] font-semibold text-[#2C7873] sm:mt-6 sm:text-sm">
          Buka modul
          <span aria-hidden="true" className="ml-2 transition group-hover:translate-x-1">
            →
          </span>
        </span>
      </div>
    </a>
  );
}
