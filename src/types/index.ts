import type { ReactNode } from "react";

export type NavItem = {
  label: string;
  href: string;
};

export type Stat = {
  value: string;
  label: string;
};

export type ServiceIconName =
  | "Database"
  | "BookOpen"
  | "BriefcaseBusiness"
  | "Award";

export type Service = {
  title: string;
  description: string;
  icon: ServiceIconName;
  href: string;
};

export type ContainerProps = {
  children: ReactNode;
  className?: string;
};

export type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "center";
};

export type ServiceCardProps = {
  service: Service;
  index: number;
};

export type StatItemProps = {
  stat: Stat;
  index: number;
};

export type SiteData = {
  brand: string;
  navigation: {
    items: NavItem[];
    cta: string;
    ctaHref: string;
    ariaLabel: string;
  };
  hero: {
    eyebrow: string;
    title: string[];
    description: string;
    primaryCta: string;
    primaryHref: string;
    secondaryCta: string;
    secondaryHref: string;
  };
  profile: {
    eyebrow: string;
    title: string;
    description: string;
    focusTitle: string;
    focusDescription: string;
    features: string[];
  };
  stats: Stat[];
  services: {
    eyebrow: string;
    title: string;
    description: string;
    items: Service[];
  };
  footer: {
    description: string;
    navigationHeading: string;
    contactHeading: string;
    location: string;
    copyright: string;
    backToTopLabel: string;
  };
  metadata: {
    title: string;
    description: string;
  };
};
