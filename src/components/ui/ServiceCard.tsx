import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Database,
} from "lucide-react";
import type { ServiceCardProps, ServiceIconName } from "@/types";

const icons: Record<ServiceIconName, typeof Database> = {
  Database,
  BookOpen,
  BriefcaseBusiness,
  Award,
};

export function ServiceCard({ service }: ServiceCardProps) {
  const Icon = icons[service.icon];

  return (
    <a
      href={service.href}
      className="group rounded-3xl border border-[#DCE8E7] bg-white p-7 transition duration-300 hover:-translate-y-2 hover:border-[#0B7A75]/40 hover:shadow-[0_22px_55px_rgba(6,29,51,0.12)] sm:p-8"
    >
      <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#0B7A75]/10 text-[#0B7A75] transition group-hover:bg-[#0B7A75] group-hover:text-white">
        <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
      </div>
      <h3 className="mt-6 text-xl font-semibold text-[#0F172A]">
        {service.title}
      </h3>
      <p className="mt-3 leading-7 text-[#64748B]">{service.description}</p>
      <span className="mt-6 inline-flex items-center text-sm font-semibold text-[#0B7A75]">
        Modul sistem
        <span aria-hidden="true" className="ml-2 transition group-hover:translate-x-1">
          →
        </span>
      </span>
    </a>
  );
}
