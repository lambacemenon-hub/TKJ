import { apiErrorResponse, ApiError, requireAdminRequest } from "@/lib/firebaseAdmin";
import { uploadPublicDrivePhoto } from "@/lib/googleDriveServer";

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const allowedPhotoTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

async function hasValidImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());

  if (file.type === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (file.type === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (file.type === "image/webp") {
    return (
      new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP"
    );
  }
  return false;
}

export async function POST(request: Request) {
  try {
    await requireAdminRequest(request);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new ApiError(400, "Form upload foto tidak valid.");
    }

    const file = formData.get("photo");
    if (!(file instanceof File)) {
      throw new ApiError(400, "Pilih file foto yang akan diunggah.");
    }
    if (!allowedPhotoTypes.has(file.type)) {
      throw new ApiError(415, "Format foto harus JPG, PNG, atau WebP.");
    }
    if (file.size === 0 || file.size > MAX_PHOTO_SIZE_BYTES) {
      throw new ApiError(413, "Ukuran foto harus lebih dari 0 dan maksimal 5 MB.");
    }
    if (!(await hasValidImageSignature(file))) {
      throw new ApiError(415, "Isi file tidak sesuai dengan format foto yang dipilih.");
    }

    return Response.json(await uploadPublicDrivePhoto(file));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
