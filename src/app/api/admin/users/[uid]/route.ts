import { FieldValue } from "firebase-admin/firestore";
import {
  apiErrorResponse,
  ApiError,
  getAdminAuth,
  getAdminFirestore,
  requireAdminRequest,
} from "@/lib/firebaseAdmin";

const managedRoles = new Map([
  ["admin", "Admin"],
  ["guru", "Guru"],
  ["kepala program", "Kepala Program"],
  ["kepala sekolah", "Kepala Sekolah"],
  ["kepala bengkel", "Kepala Bengkel"],
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasErrorCode(error: unknown, code: string): boolean {
  return (
    isRecord(error) &&
    typeof error.code === "string" &&
    error.code === code
  );
}

async function getManagedUser(request: Request, uid: string) {
  const caller = await requireAdminRequest(request);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
    throw new ApiError(400, "ID pengguna tidak valid.");
  }

  const userRef = getAdminFirestore().collection("users").doc(uid);
  const userSnapshot = await userRef.get();
  if (!userSnapshot.exists) {
    throw new ApiError(404, "Pengguna tidak ditemukan.");
  }

  const storedRole = userSnapshot.data()?.role;
  const currentRole =
    typeof storedRole === "string"
      ? managedRoles.get(storedRole.trim().toLowerCase())
      : undefined;
  if (!currentRole) {
    throw new ApiError(400, "Aksi ini hanya berlaku untuk akun non-siswa.");
  }

  return {
    callerUid: caller.uid,
    currentRole,
    userRef,
  };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  try {
    const { uid } = await params;
    const { callerUid, currentRole, userRef } = await getManagedUser(
      request,
      uid,
    );

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, "Data perubahan pengguna tidak valid.");
    }

    if (!isRecord(body)) {
      throw new ApiError(400, "Data perubahan pengguna tidak valid.");
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    if (!name || name.length > 120) {
      throw new ApiError(400, "Nama wajib diisi dan maksimal 120 karakter.");
    }
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new ApiError(400, "Format email tidak valid.");
    }
    const canonicalRole = managedRoles.get(role.toLowerCase());
    if (!canonicalRole) {
      throw new ApiError(400, "Role pengguna tidak valid.");
    }
    if (callerUid === uid && canonicalRole !== currentRole) {
      throw new ApiError(403, "Role akun yang sedang digunakan tidak dapat diubah.");
    }

    try {
      await getAdminAuth().updateUser(uid, { displayName: name, email });
    } catch (error) {
      if (hasErrorCode(error, "auth/email-already-exists")) {
        throw new ApiError(409, "Email tersebut sudah digunakan akun lain.");
      }
      if (hasErrorCode(error, "auth/user-not-found")) {
        throw new ApiError(404, "Akun Firebase Auth tidak ditemukan.");
      }
      throw error;
    }

    try {
      await userRef.update({
        name,
        email,
        ...(callerUid === uid ? {} : { role: canonicalRole }),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      console.error("Firebase Auth updated but user profile update failed:", error);
      throw new ApiError(
        500,
        "Akun Firebase Auth berhasil diperbarui, tetapi profil Firestore gagal disimpan. Hubungi pengelola.",
      );
    }

    return Response.json({ updated: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ uid: string }> },
) {
  try {
    const { uid } = await params;
    const { callerUid, userRef } = await getManagedUser(request, uid);
    if (callerUid === uid) {
      throw new ApiError(403, "Akun yang sedang digunakan tidak dapat dihapus.");
    }

    try {
      await getAdminAuth().deleteUser(uid);
    } catch (error) {
      if (!hasErrorCode(error, "auth/user-not-found")) {
        throw error;
      }
    }

    try {
      await userRef.delete();
    } catch {
      throw new ApiError(
        500,
        "Akun Firebase Auth sudah dihapus, tetapi profil Firestore gagal dihapus. Hubungi pengelola.",
      );
    }

    return Response.json({ deleted: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
