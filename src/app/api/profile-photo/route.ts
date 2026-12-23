import { apiErrorResponse, ApiError } from "@/lib/firebaseAdmin";
import { fetchPublicDrivePhoto } from "@/lib/googleDriveServer";

const DRIVE_FILE_ID_PATTERN = /^[\w-]{10,256}$/;

export async function GET(request: Request) {
  try {
    const fileId = new URL(request.url).searchParams.get("fileId");
    if (!fileId || !DRIVE_FILE_ID_PATTERN.test(fileId)) {
      throw new ApiError(400, "ID foto Google Drive tidak valid.");
    }

    return await fetchPublicDrivePhoto(fileId);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
