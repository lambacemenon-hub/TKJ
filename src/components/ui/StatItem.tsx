import type { StatItemProps } from "@/types";

export function StatItem({ stat }: StatItemProps) {
  return (
    <div className="border-l border-[#E6EBEF] px-5 py-2 first:border-l-0 sm:px-8">
      <p className="text-4xl font-semibold tracking-tight text-[#0B7A75] sm:text-5xl">
        {stat.value}
      </p>
      <p className="mt-2 text-sm text-[#64748B]">{stat.label}</p>
    </div>
  );
}
