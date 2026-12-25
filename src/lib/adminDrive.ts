import { auth } from "@/lib/firebase";

export type DriveStatus = {
  connected: boolean;
  accountEmail: string | null;
};

export type DrivePhotoUpload = {
  fileId: string;
  src: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isDriveStatus(value: unknown): value is DriveStatus {
  return (
    isRecord(value) &&
    typeof value.connected === "boolean" &&
    (typeof value.accountEmail === "string" || value.accountEmail === null)
  );
}

function isDrivePhotoUpload(value: unknown): value is DrivePhotoUpload {
  return (
    isRecord(value) &&
    typeof value.fileId === "string" &&
    typeof value.src === "string"
  );
}

export async function requestDriveApi(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Sesi admin berakhir. Silakan masuk kembali.");
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  const response = await fetch(path, { ...init, headers });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Respons server Google Drive tidak valid.");
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Permintaan Google Drive gagal.";
    throw new Error(message);
  }

  return payload;
}

export async function uploadAdminDrivePhoto(
  file: File,
): Promise<DrivePhotoUpload> {
  const formData = new FormData();
  formData.set("photo", file);
  const result = await requestDriveApi("/api/admin/drive/upload", {
    method: "POST",
    body: formData,
  });

  if (!isDrivePhotoUpload(result)) {
    throw new Error("Server tidak mengembalikan informasi foto yang valid.");
  }

  return result;
}

export async function deleteAdminDrivePhoto(fileId: string): Promise<void> {
  const result = await requestDriveApi("/api/admin/drive/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileId }),
  });

  if (!isRecord(result) || result.deleted !== true) {
    throw new Error("Server tidak mengonfirmasi penghapusan foto.");
  }
}

export function getDrivePhotoErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Foto gagal diproses oleh server Google Drive.";
}
