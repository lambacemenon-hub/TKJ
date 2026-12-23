import type { User } from "firebase/auth";
import { getIdTokenResult } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export const userRoles = [
  "Siswa",
  "Guru",
  "Admin",
  "Kepala Program",
  "Kepala Sekolah",
] as const;

export type UserRole = (typeof userRoles)[number];

export function normalizeUserRole(value: unknown): UserRole | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  return (
    userRoles.find((role) => role.toLowerCase() === normalized) ?? null
  );
}

export function isUserRole(value: unknown): value is UserRole {
  return normalizeUserRole(value) !== null;
}

export async function getAccountRole(user: User): Promise<UserRole | null> {
  let claimRole: UserRole | null = null;

  try {
    const token = await getIdTokenResult(user);
    const role = token.claims.role;
    claimRole =
      token.claims.admin === true
        ? "Admin"
        : normalizeUserRole(role);
  } catch {
    // Firestore can still provide the role when custom claims are unavailable.
  }

  try {
    const profile = await getDoc(doc(db, "users", user.uid));
    const role = profile.data()?.role;
    return normalizeUserRole(role) ?? claimRole;
  } catch {
    return claimRole;
  }
}

export async function requireAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  return user ? (await getAccountRole(user)) === "Admin" : false;
}
