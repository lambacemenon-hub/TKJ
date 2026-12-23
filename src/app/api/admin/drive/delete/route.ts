import { apiErrorResponse, ApiError, requireAdminRequest } from "@/lib/firebaseAdmin";
import { deleteDrivePhoto } from "@/lib/googleDriveServer";

export async function POST(request: Request) {
  try {
    await requireAdminRequest(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, "Permintaan penghapusan foto tidak valid.");
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("fileId" in body) ||
      typeof body.fileId !== "string" ||
      !/^[\w-]{10,256}$/.test(body.fileId)
    ) {
      throw new ApiError(400, "ID foto Google Drive tidak valid.");
    }

    await deleteDrivePhoto(body.fileId);
    return Response.json({ deleted: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
