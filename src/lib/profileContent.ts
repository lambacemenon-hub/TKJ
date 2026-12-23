import type {
  ProfilePageData,
  ProfilePageFacility,
  ProfilePageTeamMember,
} from "@/types";

const DRIVE_FILE_ID_PATTERN = /^[\w-]{10,256}$/;
const PROFILE_PHOTO_ENDPOINT = "/api/profile-photo";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getDriveFileId(src: string) {
  try {
    const url = new URL(src, "https://tkj.invalid");
    const host = url.hostname.toLowerCase();

    if (
      host === "drive.google.com" ||
      host === "drive.usercontent.google.com"
    ) {
      return url.searchParams.get("id");
    }

    if (url.pathname === PROFILE_PHOTO_ENDPOINT) {
      return url.searchParams.get("fileId");
    }

    if (host.endsWith(".googleusercontent.com")) {
      const match = url.pathname.match(/^\/d\/([\w-]+)(?:\/|$)/);
      return match?.[1] ?? null;
    }
  } catch {
    return null;
  }

  return null;
}

export function getProfilePhotoSrc(src: string, driveFileId?: string) {
  const fileId = driveFileId ?? getDriveFileId(src);
  if (!fileId || !DRIVE_FILE_ID_PATTERN.test(fileId)) {
    return src;
  }

  return `${PROFILE_PHOTO_ENDPOINT}?fileId=${encodeURIComponent(fileId)}`;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function isFacility(value: unknown): value is ProfilePageFacility {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.description === "string" &&
    isStringArray(value.tools) &&
    Array.isArray(value.photos) &&
    value.photos.length > 0 &&
    value.photos.every(
      (photo) =>
        isRecord(photo) &&
        typeof photo.src === "string" &&
        typeof photo.alt === "string" &&
        (photo.storagePath === undefined ||
          typeof photo.storagePath === "string") &&
        (photo.driveFileId === undefined ||
          typeof photo.driveFileId === "string"),
    ) &&
    (value.icon === "Network" ||
      value.icon === "Server" ||
      value.icon === "Cpu" ||
      value.icon === "BookOpen")
  );
}

function isTeamMember(value: unknown): value is ProfilePageTeamMember {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.role === "string" &&
    isStringArray(value.skills) &&
    typeof value.photoSrc === "string" &&
    typeof value.photoAlt === "string" &&
    (value.photoStoragePath === undefined ||
      typeof value.photoStoragePath === "string") &&
    (value.photoDriveFileId === undefined ||
      typeof value.photoDriveFileId === "string")
  );
}

export function isProfilePageData(value: unknown): value is ProfilePageData {
  if (!isRecord(value)) {
    return false;
  }

  const metadata = value.metadata;
  const hero = value.hero;
  const visionMission = value.visionMission;
  const learningMap = value.learningMap;
  const facilities = value.facilities;
  const team = value.team;
  const cta = value.cta;

  return (
    isRecord(metadata) &&
    typeof metadata.title === "string" &&
    typeof metadata.description === "string" &&
    isRecord(hero) &&
    typeof hero.eyebrow === "string" &&
    typeof hero.title === "string" &&
    typeof hero.subtitle === "string" &&
    typeof hero.breadcrumbHomeLabel === "string" &&
    typeof hero.breadcrumbHomeHref === "string" &&
    typeof hero.breadcrumbCurrentLabel === "string" &&
    isRecord(visionMission) &&
    typeof visionMission.eyebrow === "string" &&
    typeof visionMission.title === "string" &&
    typeof visionMission.description === "string" &&
    typeof visionMission.visionTitle === "string" &&
    typeof visionMission.visionText === "string" &&
    typeof visionMission.missionTitle === "string" &&
    isStringArray(visionMission.missionItems) &&
    typeof visionMission.goalsTitle === "string" &&
    isStringArray(visionMission.goalsItems) &&
    isRecord(learningMap) &&
    typeof learningMap.eyebrow === "string" &&
    typeof learningMap.title === "string" &&
    typeof learningMap.description === "string" &&
    Array.isArray(learningMap.levels) &&
    learningMap.levels.every(
      (level) =>
        isRecord(level) &&
        typeof level.level === "string" &&
        typeof level.title === "string" &&
        typeof level.description === "string" &&
        isStringArray(level.items),
    ) &&
    isRecord(facilities) &&
    typeof facilities.eyebrow === "string" &&
    typeof facilities.title === "string" &&
    typeof facilities.description === "string" &&
    Array.isArray(facilities.labs) &&
    facilities.labs.every(isFacility) &&
    isRecord(team) &&
    typeof team.eyebrow === "string" &&
    typeof team.title === "string" &&
    typeof team.description === "string" &&
    Array.isArray(team.members) &&
    team.members.every(isTeamMember) &&
    isRecord(cta) &&
    typeof cta.eyebrow === "string" &&
    typeof cta.title === "string" &&
    typeof cta.description === "string" &&
    typeof cta.exploreLabel === "string" &&
    typeof cta.exploreHref === "string" &&
    typeof cta.certificationLabel === "string" &&
    typeof cta.certificationHref === "string" &&
    typeof cta.contactLabel === "string" &&
    typeof cta.contactHref === "string"
  );
}
