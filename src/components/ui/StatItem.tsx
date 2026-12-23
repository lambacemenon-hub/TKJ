import type { StatItemProps } from "@/types";

const cardColors = [
  "bg-[#F6F8F8]",
  "bg-[#FFE89A]",
  "bg-[#2C7873]",
  "bg-[#004445]",
];

const textColors = [
  "text-[#021C1E]",
  "text-[#021C1E]",
  "text-white",
  "text-white",
];

export function StatItem({ stat, index }: StatItemProps) {
  const colorIndex = index % cardColors.length;

  return (
    <div
      className={`min-h-[150px] rounded-[15px] p-6 shadow-[0_12px_35px_rgba(2,28,30,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(2,28,30,0.18)] ${cardColors[colorIndex]} ${textColors[colorIndex]}`}
    >
      <p className="text-4xl font-black tracking-tight sm:text-5xl">
        {stat.value}
      </p>
      <p className="mt-3 text-sm font-semibold opacity-75">{stat.label}</p>
    </div>
  );
}
