import {
  apiErrorResponse,
  requireAdminWorkspaceRequest,
} from "@/lib/firebaseAdmin";
import { getDriveSetupStatus } from "@/lib/googleDriveServer";

export async function GET(request: Request) {
  try {
    await requireAdminWorkspaceRequest(request);
    return Response.json(await getDriveSetupStatus(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
