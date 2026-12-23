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
  id?: string;
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "center";
};

export type ServiceCardProps = {
  service: Service;
  index: number;
};

export type SocialIconName = "Instagram" | "Facebook" | "Youtube";

export type CertificationData = {
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
  portalLabel: string;
  portalHref: string;
};

export type CareerPath = {
  title: string;
  description: string;
  items: string[];
};

export type CareerProspectsData = {
  eyebrow: string;
  title: string;
  description: string;
  paths: CareerPath[];
};

export type FacilityIconName = "Network" | "Server" | "Cpu" | "BookOpen";

export type ProfilePageFacility = {
  name: string;
  description: string;
  tools: string[];
  icon: FacilityIconName;
  photos: {
    src: string;
    alt: string;
    storagePath?: string;
    driveFileId?: string;
  }[];
};

export type ProfilePageTeamMember = {
  name: string;
  role: string;
  skills: string[];
  photoSrc: string;
  photoAlt: string;
  photoStoragePath?: string;
  photoDriveFileId?: string;
};

export type ProfilePageData = {
  metadata: {
    title: string;
    description: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    breadcrumbHomeLabel: string;
    breadcrumbHomeHref: string;
    breadcrumbCurrentLabel: string;
  };
  visionMission: {
    eyebrow: string;
    title: string;
    description: string;
    visionTitle: string;
    visionText: string;
    missionTitle: string;
    missionItems: string[];
    goalsTitle: string;
    goalsItems: string[];
  };
  learningMap: {
    eyebrow: string;
    title: string;
    description: string;
    levels: {
      level: string;
      title: string;
      description: string;
      items: string[];
    }[];
  };
  facilities: {
    eyebrow: string;
    title: string;
    description: string;
    labs: ProfilePageFacility[];
  };
  team: {
    eyebrow: string;
    title: string;
    description: string;
    members: ProfilePageTeamMember[];
  };
  cta: {
    eyebrow: string;
    title: string;
    description: string;
    exploreLabel: string;
    exploreHref: string;
    certificationLabel: string;
    certificationHref: string;
    contactLabel: string;
    contactHref: string;
  };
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
  certification: CertificationData;
  careerProspects: CareerProspectsData;
  profilePage: ProfilePageData;
  footer: {
    description: string;
    navigationHeading: string;
    contactHeading: string;
    location: string;
    phoneHref: string;
    whatsappHref: string;
    emailHref: string;
    socialLinks: {
      label: string;
      href: string;
      icon: SocialIconName;
    }[];
    copyright: string;
    backToTopLabel: string;
  };
  metadata: {
    title: string;
    description: string;
  };
};
