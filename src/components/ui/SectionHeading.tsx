import type { SectionHeadingProps } from "@/types";

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "left",
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div className={isCentered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#2C7873]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="text-3xl font-semibold leading-tight text-[#021C1E] sm:text-4xl lg:text-5xl"
      >
        {title}
      </h2>
      <p className="mt-5 text-base leading-7 text-[#021C1E]/70 sm:text-lg">
        {description}
      </p>
    </div>
  );
}
