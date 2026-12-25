import { ApiError } from "@/lib/firebaseAdmin";
import { completeDriveAuthorization } from "@/lib/googleDriveServer";

const STATE_COOKIE =
  process.env.NODE_ENV === "production"
    ? "__Host-tkj-drive-state"
    : "tkj-drive-state";

function readCookie(request: Request, name: string) {
  const cookies = request.headers.get("cookie")?.split(";") ?? [];
  const cookie = cookies
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${name}=`));

  return cookie?.slice(name.length + 1) ?? null;
}

function redirectToSettings(status: "connected" | "already" | "error") {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/admin/settings?driveSetup=${status}`,
      "Cache-Control": "no-store",
      "Set-Cookie": `${STATE_COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure}`,
    },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const savedState = readCookie(request, STATE_COOKIE);
  if (!state || !savedState || state !== savedState) {
    return redirectToSettings("error");
  }

  if (url.searchParams.has("error")) {
    return redirectToSettings("error");
  }

  const code = url.searchParams.get("code");
  if (!code) {
    return redirectToSettings("error");
  }

  try {
    await completeDriveAuthorization(code);
    return redirectToSettings("connected");
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return redirectToSettings("already");
    }

    console.error("Google Drive initial authorization failed:", error);
    return redirectToSettings("error");
  }
}
