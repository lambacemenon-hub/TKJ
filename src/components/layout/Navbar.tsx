"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LogIn, Menu, X } from "lucide-react";
import { siteData } from "@/data/site";
import { Container } from "@/components/ui/Container";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#6FB98F]/25 bg-[linear-gradient(45deg,#6FB98F,#004445_52%,#021C1E)] backdrop-blur-xl">
      <Container>
        <nav
          className="flex h-20 items-center justify-between"
          aria-label={siteData.navigation.ariaLabel}
        >
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/tkj-logo.png"
              alt="Logo TKJ SMKN 2 Kolaka"
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover"
              priority
            />
            <span className="text-sm font-bold leading-tight text-white sm:text-base">
              {siteData.brand}
            </span>
          </Link>

          <div className="hidden items-center gap-8 lg:flex">
            {siteData.navigation.items.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-bold text-white transition hover:text-[#6FB98F]"
              >
                {item.label}
              </a>
            ))}
          </div>

          <a
            href={siteData.navigation.ctaHref}
            className="hidden items-center gap-2 rounded-full bg-[#6FB98F] px-5 py-3 text-sm font-semibold text-[#021C1E] transition hover:bg-[#F6F8F8] lg:inline-flex"
          >
            {siteData.navigation.cta}
            <LogIn aria-hidden="true" size={16} />
          </a>

          <button
            type="button"
            aria-label={isOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsOpen((open) => !open)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#6FB98F]/30 text-[#6FB98F] lg:hidden"
          >
            {isOpen ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
          </button>
        </nav>

        {isOpen ? (
          <div
            id="mobile-navigation"
            className="border-t border-[#6FB98F]/20 py-5 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {siteData.navigation.items.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-bold text-white transition hover:bg-[#6FB98F]/10 hover:text-[#6FB98F]"
                >
                  {item.label}
                </a>
              ))}
              <a
                href={siteData.navigation.ctaHref}
                onClick={() => setIsOpen(false)}
                className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6FB98F] px-5 py-3 text-sm font-semibold text-[#021C1E]"
              >
                {siteData.navigation.cta}
                <LogIn aria-hidden="true" size={16} />
              </a>
            </div>
          </div>
        ) : null}
      </Container>
    </header>
  );
}
