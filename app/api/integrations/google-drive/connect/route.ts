import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAdminUser } from "@/app/api/_helpers";
import { getGoogleConnectUrl } from "@/lib/google/oauth";
import { isGoogleDriveConfigured } from "@/lib/runtime";

export const runtime = "nodejs";

const GOOGLE_DRIVE_STATE_COOKIE = "deskfit-google-drive-state";

export async function GET(request: Request) {
  const admin = await requireApiAdminUser();
  if (!admin) {
    return NextResponse.redirect(new URL("/profil?storage=forbidden", request.url));
  }

  if (!isGoogleDriveConfigured()) {
    return NextResponse.redirect(new URL("/profil/storage?storage=demo", request.url));
  }

  const state = randomUUID();
  const authUrl = getGoogleConnectUrl({
    state,
    loginHint: admin.authUser.email,
  });

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(GOOGLE_DRIVE_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15,
  });

  return response;
}
