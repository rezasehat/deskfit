import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireApiAdminUser } from "@/app/api/_helpers";
import { connectOwnerDrive } from "@/features/storage/service";

export const runtime = "nodejs";

const GOOGLE_DRIVE_STATE_COOKIE = "deskfit-google-drive-state";

function redirectWithStatus(request: Request, query: string) {
  return NextResponse.redirect(new URL(`/profil/storage?${query}`, request.url));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_DRIVE_STATE_COOKIE)?.value;

  if (oauthError) {
    const response = redirectWithStatus(request, "storage=oauth-denied");
    response.cookies.set(GOOGLE_DRIVE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    const response = redirectWithStatus(request, "storage=invalid-state");
    response.cookies.set(GOOGLE_DRIVE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  const admin = await requireApiAdminUser();
  if (!admin) {
    const response = redirectWithStatus(request, "storage=forbidden");
    response.cookies.set(GOOGLE_DRIVE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  try {
    await connectOwnerDrive({
      ownerAppUser: admin.appUser,
      authorizationCode: code,
    });

    const response = redirectWithStatus(request, "storage=connected");
    response.cookies.set(GOOGLE_DRIVE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch {
    const response = redirectWithStatus(request, "storage=connect-failed");
    response.cookies.set(GOOGLE_DRIVE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }
}
