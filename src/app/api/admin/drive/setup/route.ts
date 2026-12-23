import { randomBytes } from "node:crypto";
import { apiErrorResponse, requireAdminRequest } from "@/lib/firebaseAdmin";
import { createDriveAuthorization } from "@/lib/googleDriveServer";

const STATE_COOKIE =
  process.env.NODE_ENV === "production"
    ? "__Host-tkj-drive-state"
    : "tkj-drive-state";

export async function POST(request: Request) {
  try {
    await requireAdminRequest(request);
    const state = randomBytes(32).toString("hex");
    const authorizationUrl = await createDriveAuthorization(state);
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

    return Response.json(
      { authorizationUrl },
      {
        headers: {
          "Set-Cookie": `${STATE_COOKIE}=${state}; Max-Age=600; Path=/; HttpOnly; SameSite=Lax${secure}`,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
