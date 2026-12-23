import Image from "next/image";
import Link from "next/link";
import {
  ArrowUp,
  Camera,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  UsersRound,
} from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

const socialIcons = {
  Instagram: Camera,
  Facebook: UsersRound,
  Youtube: Play,
};

export function Footer() {
  return (
    <footer id="contact" className="bg-[#004445] text-[#F6F8F8]">
      <Container>
        <div className="grid gap-12 py-16 text-center sm:grid-cols-2 sm:text-left lg:grid-cols-[1.5fr_0.7fr_1fr] lg:gap-20 lg:py-20">
          <div className="w-full">
            <Link href="/" className="flex items-center justify-center gap-4 sm:justify-start">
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
            </Link>
            <p className="mx-auto mt-5 max-w-sm leading-7 text-white/65 sm:mx-0">
              {siteData.footer.description}
            </p>
          </div>

          <div className="w-full">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
              {siteData.footer.navigationHeading}
            </h2>
            <div className="mt-5 flex flex-col items-center gap-3 sm:items-start">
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

          <div className="flex w-full flex-col items-center text-center sm:items-start sm:text-left">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
              {siteData.footer.contactHeading}
            </h2>

            <a
              href="https://www.google.com/maps/search/?api=1&query=-4.154798,121.683699"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex items-center justify-center gap-3 text-sm text-white/70 transition hover:text-[#6FB98F] sm:justify-start"
            >
              <MapPin aria-hidden="true" size={17} />
              {siteData.footer.location}
            </a>

            <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
              <a
                href={siteData.footer.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Hubungi jurusan melalui WhatsApp"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/75 transition hover:border-[#6FB98F] hover:text-[#6FB98F]"
              >
                <MessageCircle aria-hidden="true" size={16} />
                WhatsApp
              </a>
              <a
                href={siteData.footer.phoneHref}
                aria-label="Telepon jurusan"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/75 transition hover:border-[#6FB98F] hover:text-[#6FB98F]"
              >
                <Phone aria-hidden="true" size={16} />
                Telepon
              </a>
              <a
                href={siteData.footer.emailHref}
                aria-label="Email resmi jurusan"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/75 transition hover:border-[#6FB98F] hover:text-[#6FB98F]"
              >
                <Mail aria-hidden="true" size={16} />
                Email
              </a>
            </div>

            <div
              aria-label="Media sosial jurusan"
              className="mt-5 flex justify-center gap-3 sm:justify-start"
            >
              {siteData.footer.socialLinks.map((social) => {
                const Icon = socialIcons[social.icon];
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.label} jurusan`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#6FB98F] hover:bg-[#6FB98F] hover:text-[#021C1E]"
                  >
                    <Icon aria-hidden="true" size={18} />
                  </a>
                );
              })}
            </div>

            <div className="-mx-5 mt-4 h-[280px] w-[calc(100%+2.5rem)] overflow-hidden sm:mx-0 sm:h-[320px] sm:w-full sm:rounded-[15px] lg:h-[280px]">
              <iframe
                title="Peta lokasi SMKN 2 Kolaka"
                src="https://www.google.com/maps?q=-4.154798,121.683699&t=k&z=16&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="block h-full w-full border-0"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 border-t border-white/10 py-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs text-white/45">{siteData.footer.copyright}</p>
          <a
            href="#home"
            aria-label={siteData.footer.backToTopLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#6FB98F]/40 text-[#F6F8F8]/70 transition hover:border-[#6FB98F] hover:bg-[#6FB98F] hover:text-[#021C1E]"
          >
            <ArrowUp aria-hidden="true" size={17} />
          </a>
        </div>
      </Container>
    </footer>
  );
}
