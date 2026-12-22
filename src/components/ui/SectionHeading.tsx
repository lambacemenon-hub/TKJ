import type { SectionHeadingProps } from "@/types";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div className={isCentered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#0B7A75]">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-semibold leading-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <p className="mt-5 text-base leading-7 text-[#64748B] sm:text-lg">
        {description}
      </p>
    </div>
  );
}
