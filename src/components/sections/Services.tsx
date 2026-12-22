import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ServiceCard } from "@/components/ui/ServiceCard";

export function Services() {
  return (
    <section id="systems" className="bg-[#F3F9F8] py-24 sm:py-28 lg:py-32">
      <Container>
        <SectionHeading
          eyebrow={siteData.services.eyebrow}
          title={siteData.services.title}
          description={siteData.services.description}
          align="center"
        />

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {siteData.services.items.map((service) => (
            <ServiceCard key={service.title} service={service} />
          ))}
        </div>
      </Container>
    </section>
  );
}
