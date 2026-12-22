import Image from "next/image";
import { ArrowUp, MapPin } from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

export function Footer() {
  return (
    <footer id="contact" className="bg-[#061D33] text-white">
      <Container>
        <div className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.7fr_1fr] lg:gap-20 lg:py-20">
          <div>
            <a href="#home" className="flex items-center gap-4">
              <Image
                src="/tkj-logo.png"
                alt="Logo TKJ SMKN 2 Kolaka"
                width={52}
                height={52}
                className="h-13 w-13 rounded-full object-cover"
              />
              <span className="text-xl font-semibold tracking-tight">
                {siteData.brand}
              </span>
            </a>
            <p className="mt-5 max-w-sm leading-7 text-white/65">
              {siteData.footer.description}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
              {siteData.footer.navigationHeading}
            </h2>
            <div className="mt-5 flex flex-col gap-3">
              {siteData.navigation.items.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm text-white/70 transition hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
              {siteData.footer.contactHeading}
            </h2>
            <div className="mt-5 space-y-4">
              <p className="flex items-center gap-3 text-sm text-white/70">
                <MapPin aria-hidden="true" size={17} />
                {siteData.footer.location}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 py-6">
          <p className="text-xs text-white/45">{siteData.footer.copyright}</p>
          <a
            href="#home"
            aria-label={siteData.footer.backToTopLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#0B7A75] hover:bg-[#0B7A75]"
          >
            <ArrowUp aria-hidden="true" size={17} />
          </a>
        </div>
      </Container>
    </footer>
  );
}
