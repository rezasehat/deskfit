import { NextResponse } from "next/server";
import {
  getCurrentAppUser,
  getCurrentAuthUser,
  isAllowedAdminEmail,
  syncUserToNeon,
} from "@/lib/auth/session";
import { toStorageError } from "@/lib/storage/errors";
import { isLiveMode } from "@/lib/runtime";

export async function requireApiAppUser() {
  return getCurrentAppUser({ useDemoFallback: !isLiveMode() });
}

export async function requireApiAdminUser() {
  const authUser = await getCurrentAuthUser({ useDemoFallback: !isLiveMode() });
  if (!authUser || !isAllowedAdminEmail(authUser.email)) {
    return null;
  }

  const appUser = await syncUserToNeon(authUser);
  return { authUser, appUser };
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json(
    {
      ok: false,
      error: message,
    },
    { status },
  );
}

export function jsonOk<T>(payload: T, status = 200) {
  return NextResponse.json(
    {
      ok: true,
      ...payload,
    },
    { status },
  );
}

export function jsonStorageError(error: unknown, fallback?: string) {
  const storageError = toStorageError(error, fallback);

  return NextResponse.json(
    {
      ok: false,
      error: storageError.message,
      code: storageError.code,
    },
    {
      status: storageError.status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export function jsonStorageOk<T>(payload: T, status = 200) {
  return NextResponse.json(
    {
      ok: true,
      ...payload,
    },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
