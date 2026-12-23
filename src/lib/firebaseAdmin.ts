import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { unstable_rethrow } from "next/navigation";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type FirebaseServiceAccount = {
  project_id?: unknown;
  client_email?: unknown;
  private_key?: unknown;
};

function getAdminApp() {
  const existingApp = getApps().find((app) => app.name === "tkj-server");
  if (existingApp) {
    return existingApp;
  }

  const encodedCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!encodedCredentials) {
    throw new ApiError(
      503,
      "Firebase Admin belum dikonfigurasi di environment server.",
    );
  }

  let credentials: FirebaseServiceAccount;
  try {
    credentials = JSON.parse(
      Buffer.from(encodedCredentials, "base64").toString("utf8"),
    ) as FirebaseServiceAccount;
  } catch {
    throw new ApiError(
      503,
      "FIREBASE_SERVICE_ACCOUNT_BASE64 bukan kredensial service account yang valid.",
    );
  }

  if (
    typeof credentials.project_id !== "string" ||
    typeof credentials.client_email !== "string" ||
    typeof credentials.private_key !== "string"
  ) {
    throw new ApiError(
      503,
      "Kredensial Firebase Admin tidak memuat project_id, client_email, dan private_key.",
    );
  }

  return initializeApp(
    {
      credential: cert({
        projectId: credentials.project_id,
        clientEmail: credentials.client_email,
        privateKey: credentials.private_key,
      }),
      projectId: credentials.project_id,
    },
    "tkj-server",
  );
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminFirestore() {
  return getFirestore(getAdminApp());
}

function normalizeRole(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const role = value.trim().toLowerCase();
  return ["siswa", "guru", "admin", "kepala program", "kepala sekolah"].includes(
    role,
  )
    ? role
    : null;
}

export async function requireAdminRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) {
    throw new ApiError(401, "Sesi admin tidak ditemukan. Silakan masuk kembali.");
  }

  let decodedToken;
  try {
    decodedToken = await getAdminAuth().verifyIdToken(match[1]);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(401, "Sesi admin tidak valid atau sudah berakhir.");
  }

  const userDocument = await getAdminFirestore()
    .collection("users")
    .doc(decodedToken.uid)
    .get();
  const firestoreRole = normalizeRole(userDocument.data()?.role);
  const claimRole =
    decodedToken.admin === true
      ? "admin"
      : normalizeRole(decodedToken.role);
  const role = firestoreRole ?? claimRole;

  if (role !== "admin") {
    throw new ApiError(403, "Hanya akun Admin yang dapat mengelola foto profil.");
  }

  return { uid: decodedToken.uid };
}

export function apiErrorResponse(error: unknown) {
  unstable_rethrow(error);

  if (error instanceof ApiError) {
    return Response.json(
      { error: error.message },
      {
        status: error.status,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  console.error("Admin API request failed:", error);
  return Response.json(
    { error: "Permintaan gagal diproses. Periksa konfigurasi dan koneksi server." },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
