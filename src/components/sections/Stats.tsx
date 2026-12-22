import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";
import { StatItem } from "@/components/ui/StatItem";

export function Stats() {
  return (
    <section id="about" className="border-y border-[#E6EBEF] bg-white">
      <Container>
        <div className="grid grid-cols-2 py-10 sm:py-12 lg:grid-cols-4">
          {siteData.stats.map((stat) => (
            <StatItem key={stat.label} stat={stat} />
          ))}
        </div>
      </Container>
    </section>
  );
}
