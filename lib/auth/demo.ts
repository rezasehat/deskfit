import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { createDemoState } from "@/data/demo";
import { readMockState } from "@/data/mock/store";

export const DEMO_USER_COOKIE = "deskfit-demo-user";

export async function getDemoUserIdFromCookies() {
  const cookieStore = await cookies();
  return cookieStore.get(DEMO_USER_COOKIE)?.value ?? null;
}

export function getDefaultDemoUserId() {
  return (
    readMockState().profiles[0]?.id ??
    createDemoState().profiles[0]?.id ??
    null
  );
}

export function applyDemoUserCookie(response: NextResponse, userId: string | null) {
  if (!userId) {
    response.cookies.delete(DEMO_USER_COOKIE);
    return response;
  }

  response.cookies.set(DEMO_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
