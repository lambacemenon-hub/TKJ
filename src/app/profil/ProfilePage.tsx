"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Network,
  ServerCog,
  Target,
} from "lucide-react";
import { siteData } from "@/data/site";
import { db } from "@/lib/firebase";
import { getProfilePhotoSrc, isProfilePageData } from "@/lib/profileContent";
import type { ProfilePageData } from "@/types";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PhotoFrame } from "@/components/ui/PhotoFrame";

const facilityIcons = {
  Network,
  Server: ServerCog,
  Cpu,
  BookOpen,
};

function FacilityPhotoCarousel({
  photos,
  roomName,
}: {
  photos: ProfilePageData["facilities"]["labs"][number]["photos"];
  roomName: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (photos.length <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentIndex((index) => (index + 1) % photos.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [photos.length]);

  const photo = photos[currentIndex % photos.length];

  if (!photo) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label={`Galeri foto ${roomName}`}
      aria-live="polite"
      className="mt-6 overflow-hidden rounded-2xl bg-[#004445]/10"
    >
      <PhotoFrame
        key={photo.src}
        src={getProfilePhotoSrc(photo.src, photo.driveFileId)}
        alt={photo.alt}
        width={640}
        height={360}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        className="h-44 w-full bg-[#004445]/10"
      />
      {photos.length > 1 ? (
        <div
          aria-hidden="true"
          className="flex justify-center gap-1.5 pb-3"
        >
          {photos.map((item, index) => (
            <span
              key={item.src}
              className={`h-1.5 rounded-full transition-all ${
                index === currentIndex % photos.length
                  ? "w-5 bg-[#2C7873]"
                  : "w-1.5 bg-[#004445]/25"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ProfilePage() {
  const [profile, setProfile] = useState<ProfilePageData>(
    siteData.profilePage,
  );
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const snapshot = await getDoc(doc(db, "profilePage", "content"));
        if (!active) {
          return;
        }

        if (snapshot.exists()) {
          const data = snapshot.data();
          if (isProfilePageData(data)) {
            setProfile(data);
          } else {
            setLoadError(
              "Format konten profil tidak valid. Konten bawaan ditampilkan.",
            );
          }
        }
      } catch (error) {
        if (active) {
          console.error("Gagal memuat konten profil:", error);
          setLoadError(
            "Konten profil belum dapat dimuat. Konten bawaan ditampilkan.",
          );
        }
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <main>
        {loadError ? (
          <p
            role="status"
            className="bg-[#F6F8F8] px-5 py-3 text-center text-sm text-[#982323]"
          >
            {loadError}
          </p>
        ) : null}
        <section
          id="home"
          aria-labelledby="profile-page-title"
          className="bg-[linear-gradient(135deg,#021C1E,#004445_68%,#2C7873)] pb-20 pt-32 text-white sm:pb-24 sm:pt-36 lg:pb-28"
        >
          <Container>
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-white/65">
                <li>
                  <Link
                    href={profile.hero.breadcrumbHomeHref}
                    className="transition hover:text-[#6FB98F]"
                  >
                    {profile.hero.breadcrumbHomeLabel}
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="font-semibold text-[#6FB98F]">
                  {profile.hero.breadcrumbCurrentLabel}
                </li>
              </ol>
            </nav>

            <div className="max-w-4xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6FB98F]">
                {profile.hero.eyebrow}
              </p>
              <h1
                id="profile-page-title"
                className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl"
              >
                {profile.hero.title}
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-white/70 sm:text-lg">
                {profile.hero.subtitle}
              </p>
            </div>
          </Container>
        </section>

        <section
          id="vision-mission"
          aria-labelledby="vision-mission-title"
          className="bg-[#F6F8F8] py-24 sm:py-28 lg:py-32"
        >
          <Container>
            <SectionHeading
              id="vision-mission-title"
              eyebrow={profile.visionMission.eyebrow}
              title={profile.visionMission.title}
              description={profile.visionMission.description}
              align="center"
            />

            <div className="mt-14">
              <article className="rounded-[2rem] bg-[#004445] p-7 text-white shadow-[0_18px_50px_rgba(2,28,30,0.14)] sm:p-10">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#6FB98F] text-[#021C1E]">
                    <Target aria-hidden="true" size={24} />
                  </span>
                  <div>
                    <h3 className="text-2xl font-semibold">
                      {profile.visionMission.visionTitle}
                    </h3>
                    <p className="mt-4 text-base leading-8 text-white/75 sm:text-lg">
                      {profile.visionMission.visionText}
                    </p>
                  </div>
                </div>
              </article>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {[
                  {
                    title: profile.visionMission.missionTitle,
                    items: profile.visionMission.missionItems,
                  },
                  {
                    title: profile.visionMission.goalsTitle,
                    items: profile.visionMission.goalsItems,
                  },
                ].map((group) => (
                  <article
                    key={group.title}
                    className="rounded-[2rem] border border-[#004445]/10 bg-white p-7 sm:p-9"
                  >
                    <h3 className="text-2xl font-semibold text-[#021C1E]">
                      {group.title}
                    </h3>
                    <ul className="mt-6 space-y-4">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-3 text-sm leading-6 text-[#021C1E]/75 sm:text-base"
                        >
                          <CheckCircle2
                            aria-hidden="true"
                            size={20}
                            className="mt-0.5 shrink-0 text-[#2C7873]"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          </Container>
        </section>

        <section
          id="learning-map"
          aria-labelledby="learning-map-title"
          className="bg-white py-24 sm:py-28 lg:py-32"
        >
          <Container>
            <SectionHeading
              id="learning-map-title"
              eyebrow={profile.learningMap.eyebrow}
              title={profile.learningMap.title}
              description={profile.learningMap.description}
              align="center"
            />

            <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
              {profile.learningMap.levels.map((level, index) => (
                <article
                  key={level.level}
                  className="relative overflow-hidden rounded-[2rem] border border-[#004445]/10 bg-[#F6F8F8] p-7 sm:p-8"
                >
                  <span
                    aria-hidden="true"
                    className="absolute right-5 top-5 text-6xl font-black text-[#004445]/5"
                  >
                    {index + 1}
                  </span>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2C7873]">
                    {level.level}
                  </p>
                  <h3 className="mt-4 text-2xl font-semibold leading-tight text-[#021C1E]">
                    {level.title}
                  </h3>
                  <p className="mt-4 leading-7 text-[#021C1E]/65">
                    {level.description}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {level.items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 text-sm font-medium text-[#021C1E]/80"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#6FB98F]"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </Container>
        </section>

        <section
          id="facilities"
          aria-labelledby="facilities-title"
          className="bg-[#F6F8F8] py-24 sm:py-28 lg:py-32"
        >
          <Container>
            <SectionHeading
              id="facilities-title"
              eyebrow={profile.facilities.eyebrow}
              title={profile.facilities.title}
              description={profile.facilities.description}
              align="center"
            />

            <div className="mt-14 flex flex-wrap gap-5">
              {profile.facilities.labs.map((lab) => {
                const Icon = facilityIcons[lab.icon];
                return (
                  <article
                    key={lab.name}
                    className="w-full rounded-[2rem] border border-[#004445]/10 bg-white p-7 transition hover:-translate-y-1 hover:border-[#6FB98F] hover:shadow-[0_18px_45px_rgba(2,28,30,0.12)] sm:w-[calc(50%_-_10px)] lg:w-auto lg:basis-[calc(25%_-_15px)] lg:flex-grow"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#004445] text-[#6FB98F]">
                      <Icon aria-hidden="true" size={26} />
                    </div>
                    <h3 className="mt-6 text-xl font-semibold text-[#021C1E]">
                      {lab.name}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-[#021C1E]/65">
                      {lab.description}
                    </p>
                    <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-[#2C7873]">
                      Alat utama
                    </p>
                    <ul className="mt-3 space-y-2">
                      {lab.tools.map((tool) => (
                        <li
                          key={tool}
                          className="text-sm text-[#021C1E]/75"
                        >
                          • {tool}
                        </li>
                      ))}
                    </ul>

                    <FacilityPhotoCarousel
                      photos={lab.photos}
                      roomName={lab.name}
                    />
                  </article>
                );
              })}
            </div>
          </Container>
        </section>

        <section
          id="team"
          aria-labelledby="team-title"
          className="bg-white py-24 sm:py-28 lg:py-32"
        >
          <Container>
            <SectionHeading
              id="team-title"
              eyebrow={profile.team.eyebrow}
              title={profile.team.title}
              description={profile.team.description}
              align="center"
            />

            <div className="mt-14 flex flex-wrap gap-5">
              {profile.team.members.map((member) => (
                <article
                  key={member.name}
                  className="group w-full min-w-0 flex-grow rounded-[2rem] border border-[#004445]/10 bg-[#F6F8F8] p-6 text-center transition hover:-translate-y-1 hover:border-[#6FB98F] hover:shadow-[0_18px_45px_rgba(2,28,30,0.12)] sm:w-[calc(50%_-_10px)] lg:w-auto lg:basis-[calc(25%_-_15px)]"
                >
                  <PhotoFrame
                    src={getProfilePhotoSrc(
                      member.photoSrc,
                      member.photoDriveFileId,
                    )}
                    alt={member.photoAlt}
                    width={640}
                    height={480}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="aspect-[4/3] max-h-72 w-full rounded-2xl bg-[#6FB98F]/20 transition-transform duration-500 group-hover:scale-105"
                    imageClassName={
                      member.photoSrc === "/tkj-logo.png" ? "p-6" : ""
                    }
                  />
                  <h3 className="mt-5 text-lg font-semibold text-[#021C1E]">
                    {member.name}
                  </h3>
                  <p className="mt-2 text-sm font-bold text-[#2C7873]">
                    {member.role}
                  </p>
                  <ul className="mt-5 space-y-2">
                    {member.skills.map((skill) => (
                      <li key={skill} className="text-xs leading-5 text-[#021C1E]/65">
                        {skill}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </Container>
        </section>

        <section
          id="profile-cta"
          aria-labelledby="profile-cta-title"
          className="bg-[#004445] py-20 text-white sm:py-24"
        >
          <Container>
            <div className="flex flex-col items-center text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6FB98F]">
                {profile.cta.eyebrow}
              </p>
              <h2
                id="profile-cta-title"
                className="mt-4 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl"
              >
                {profile.cta.title}
              </h2>
              <p className="mt-5 max-w-2xl leading-7 text-white/70">
                {profile.cta.description}
              </p>
              <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
                <Link
                  href={profile.cta.exploreHref}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#6FB98F] px-6 py-3 text-sm font-bold text-[#021C1E] transition hover:bg-[#F6F8F8]"
                >
                  {profile.cta.exploreLabel}
                  <ArrowRight aria-hidden="true" size={18} />
                </Link>
                <a
                  href={profile.cta.certificationHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${profile.cta.certificationLabel} - membuka tab baru`}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:border-[#6FB98F] hover:text-[#6FB98F]"
                >
                  {profile.cta.certificationLabel}
                  <ExternalLink aria-hidden="true" size={18} />
                </a>
                <Link
                  href={profile.cta.contactHref}
                  className="inline-flex items-center justify-center rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:border-[#6FB98F] hover:text-[#6FB98F]"
                >
                  {profile.cta.contactLabel}
                </Link>
              </div>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}
