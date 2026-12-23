import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { ApiError, getAdminFirestore } from "@/lib/firebaseAdmin";

const DRIVE_API_URL = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_API_URL = "https://www.googleapis.com/upload/drive/v3";
const DRIVE_PUBLIC_PHOTO_URL = "https://drive.google.com/uc";
const DRIVE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_SETUP_COLLECTION = "privateConfig";
const DRIVE_SETUP_DOCUMENT = "googleDrive";
const MAX_PUBLIC_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PUBLIC_PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

type StoredDriveCredentials = {
  accountEmail?: unknown;
  ciphertext?: unknown;
  iv?: unknown;
  authTag?: unknown;
};

type GoogleTokenResponse = {
  access_token?: unknown;
  refresh_token?: unknown;
  error?: unknown;
};

type GoogleDriveErrorResponse = {
  error?: string | { message?: string };
  error_description?: string;
};

function getOAuthConfig(): OAuthConfig {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_DRIVE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new ApiError(
      503,
      "OAuth Google Drive belum lengkap di environment server.",
    );
  }

  return { clientId, clientSecret, redirectUri };
}

function getEncryptionKey() {
  const encodedKey = process.env.GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY;
  if (!encodedKey) {
    throw new ApiError(
      503,
      "GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY belum dikonfigurasi.",
    );
  }

  const key = Buffer.from(encodedKey, "base64");
  if (key.length !== 32) {
    throw new ApiError(
      503,
      "GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY harus berupa Base64 dari 32 byte.",
    );
  }

  return key;
}

function driveCredentialsDocument() {
  return getAdminFirestore()
    .collection(DRIVE_SETUP_COLLECTION)
    .doc(DRIVE_SETUP_DOCUMENT);
}

function decryptRefreshToken(
  credentials: StoredDriveCredentials,
  encryptionKey: Buffer,
) {
  if (
    typeof credentials.ciphertext !== "string" ||
    typeof credentials.iv !== "string" ||
    typeof credentials.authTag !== "string"
  ) {
    throw new ApiError(500, "Kredensial Google Drive tersimpan tidak valid.");
  }

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey,
      Buffer.from(credentials.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(credentials.authTag, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(credentials.ciphertext, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new ApiError(
      500,
      "Kunci enkripsi Google Drive tidak cocok dengan setup awal.",
    );
  }
}

export async function getDriveSetupStatus() {
  getOAuthConfig();
  const encryptionKey = getEncryptionKey();
  const snapshot = await driveCredentialsDocument().get();
  if (!snapshot.exists) {
    return { connected: false, accountEmail: null };
  }

  const data = snapshot.data() as StoredDriveCredentials;
  if (
    typeof data.accountEmail !== "string" ||
    typeof data.ciphertext !== "string" ||
    typeof data.iv !== "string" ||
    typeof data.authTag !== "string"
  ) {
    throw new ApiError(
      500,
      "Konfigurasi Google Drive tersimpan tidak valid. Hubungi pengelola sistem.",
    );
  }

  decryptRefreshToken(data, encryptionKey);
  return { connected: true, accountEmail: data.accountEmail };
}

export async function createDriveAuthorization(state: string) {
  const config = getOAuthConfig();
  const status = await getDriveSetupStatus();
  if (status.connected) {
    throw new ApiError(409, "Google Drive sekolah sudah dikonfigurasi.");
  }

  const authorizationUrl = new URL(
    "https://accounts.google.com/o/oauth2/v2/auth",
  );
  authorizationUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope:
      "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email",
    access_type: "offline",
    prompt: "consent select_account",
    include_granted_scopes: "true",
    state,
  }).toString();

  return authorizationUrl.toString();
}

async function getGoogleError(response: Response) {
  let message = response.statusText || "Google menolak permintaan.";
  try {
    const body = (await response.json()) as GoogleDriveErrorResponse;
    message =
      body.error_description ||
      (typeof body.error === "string" ? body.error : body.error?.message) ||
      message;
  } catch {
    // Keep the HTTP status text when the response is not JSON.
  }
  return message;
}

export async function completeDriveAuthorization(code: string) {
  const config = getOAuthConfig();
  const encryptionKey = getEncryptionKey();
  const tokenResponse = await fetch(DRIVE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenResponse.ok) {
    throw new ApiError(
      502,
      `Google menolak koneksi awal Drive: ${await getGoogleError(tokenResponse)}`,
    );
  }

  const tokens = (await tokenResponse.json()) as GoogleTokenResponse;
  if (
    typeof tokens.access_token !== "string" ||
    typeof tokens.refresh_token !== "string"
  ) {
    throw new ApiError(
      502,
      "Google tidak memberikan refresh token. Cabut izin aplikasi pada akun sekolah lalu ulangi setup.",
    );
  }

  const profileResponse = await fetch(
    "https://www.googleapis.com/oauth2/v2/userinfo",
    { headers: { Authorization: `Bearer ${tokens.access_token}` } },
  );
  if (!profileResponse.ok) {
    throw new ApiError(
      502,
      `Identitas akun Google gagal diverifikasi: ${await getGoogleError(profileResponse)}`,
    );
  }

  const profile = (await profileResponse.json()) as {
    email?: unknown;
    verified_email?: unknown;
  };
  if (
    typeof profile.email !== "string" ||
    profile.verified_email !== true
  ) {
    throw new ApiError(
      502,
      "Google tidak mengembalikan email akun sekolah yang terverifikasi.",
    );
  }
  const accountEmail = profile.email.toLowerCase();

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  const ciphertext = Buffer.concat([
    cipher.update(tokens.refresh_token, "utf8"),
    cipher.final(),
  ]);
  const reference = driveCredentialsDocument();

  await getAdminFirestore().runTransaction(async (transaction) => {
    const existing = await transaction.get(reference);
    if (existing.exists) {
      throw new ApiError(
        409,
        "Akun Google Drive sudah dikunci dan tidak dapat diganti dari panel admin.",
      );
    }

    transaction.create(reference, {
      accountEmail,
      ciphertext: ciphertext.toString("base64"),
      iv: iv.toString("base64"),
      authTag: cipher.getAuthTag().toString("base64"),
      createdAt: FieldValue.serverTimestamp(),
    });
  });
}

async function getRefreshToken() {
  const encryptionKey = getEncryptionKey();
  const snapshot = await driveCredentialsDocument().get();
  if (!snapshot.exists) {
    throw new ApiError(
      409,
      "Google Drive sekolah belum dikonfigurasi. Selesaikan setup awal terlebih dahulu.",
    );
  }

  const credentials = snapshot.data() as StoredDriveCredentials;
  return decryptRefreshToken(credentials, encryptionKey);
}

async function getDriveAccessToken() {
  const config = getOAuthConfig();
  const refreshToken = await getRefreshToken();
  const response = await fetch(DRIVE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    const error = await getGoogleError(response);
    throw new ApiError(
      response.status === 400
        ? 409
        : 502,
      `Akses akun Google sekolah gagal diperbarui: ${error}. Periksa izin OAuth atau lakukan setup ulang.`,
    );
  }

  const tokens = (await response.json()) as GoogleTokenResponse;
  if (typeof tokens.access_token !== "string") {
    throw new ApiError(502, "Google tidak mengembalikan access token.");
  }

  return tokens.access_token;
}

async function getDriveApiError(response: Response) {
  return new ApiError(
    response.status,
    `Google Drive API: ${await getGoogleError(response)}`,
  );
}

export async function uploadPublicDrivePhoto(file: File) {
  const accessToken = await getDriveAccessToken();
  const metadata = {
    name: `TKJ-${file.name.replace(/[^\w.-]/g, "_")}`,
    mimeType: file.type,
    description: "Foto profil publik Jurusan TKJ SMKN 2 Kolaka.",
  };
  const boundary = `tkj_drive_${randomBytes(18).toString("hex")}`;
  const contentType = `multipart/related; boundary=${boundary}`;
  const body = new Blob(
    [
      `--${boundary}\r\n`,
      "Content-Type: application/json; charset=UTF-8\r\n\r\n",
      JSON.stringify(metadata),
      `\r\n--${boundary}\r\n`,
      `Content-Type: ${file.type}\r\n\r\n`,
      file,
      `\r\n--${boundary}--`,
    ],
    { type: contentType },
  );

  const response = await fetch(
    `${DRIVE_UPLOAD_API_URL}/files?uploadType=multipart&fields=id`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": contentType,
      },
      body,
    },
  );
  if (!response.ok) {
    throw await getDriveApiError(response);
  }

  const result = (await response.json()) as { id?: unknown };
  if (typeof result.id !== "string" || !result.id) {
    throw new ApiError(502, "Google Drive tidak mengembalikan ID file foto.");
  }

  const permissionResponse = await fetch(
    `${DRIVE_API_URL}/files/${encodeURIComponent(result.id)}/permissions?fields=id`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: "anyone", role: "reader" }),
    },
  );

  if (!permissionResponse.ok) {
    const sharingError = await getDriveApiError(permissionResponse);
    try {
      const cleanupResponse = await fetch(
        `${DRIVE_API_URL}/files/${encodeURIComponent(result.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      if (!cleanupResponse.ok && cleanupResponse.status !== 404) {
        console.warn(
          "File Drive gagal dibagikan publik dan tidak dapat dibersihkan:",
          await getDriveApiError(cleanupResponse),
        );
      }
    } catch (error) {
      console.warn("Gagal membersihkan file Drive yang tidak terbagikan:", error);
    }
    throw sharingError;
  }

  return {
    fileId: result.id,
    src: `/api/profile-photo?fileId=${encodeURIComponent(result.id)}`,
  };
}

export async function fetchPublicDrivePhoto(fileId: string) {
  const response = await fetch(
    `${DRIVE_PUBLIC_PHOTO_URL}?${new URLSearchParams({
      export: "view",
      id: fileId,
    })}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new ApiError(
      404,
      "Foto Google Drive tidak ditemukan atau tidak dapat diakses publik.",
    );
  }

  const finalHost = new URL(response.url).hostname;
  if (
    finalHost !== "drive.google.com" &&
    finalHost !== "drive.usercontent.google.com"
  ) {
    throw new ApiError(502, "Google Drive mengembalikan alamat foto yang tidak valid.");
  }

  const contentType = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (!contentType || !ALLOWED_PUBLIC_PHOTO_TYPES.has(contentType)) {
    throw new ApiError(
      404,
      "File Google Drive tidak tersedia sebagai foto publik.",
    );
  }

  const contentLength = Number(response.headers.get("content-length"));
  if (
    !Number.isSafeInteger(contentLength) ||
    contentLength <= 0 ||
    contentLength > MAX_PUBLIC_PHOTO_SIZE_BYTES
  ) {
    throw new ApiError(413, "Ukuran foto publik tidak valid atau terlalu besar.");
  }

  return new Response(response.body, {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      "Content-Length": String(contentLength),
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function deleteDrivePhoto(fileId: string) {
  const accessToken = await getDriveAccessToken();
  const response = await fetch(
    `${DRIVE_API_URL}/files/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (response.ok || response.status === 404) {
    return;
  }

  throw await getDriveApiError(response);
}
