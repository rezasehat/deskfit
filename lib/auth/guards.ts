import "server-only";

import { notFound, redirect } from "next/navigation";
import type { MediaAsset } from "@/types";
import {
  getCurrentAppUser,
  getCurrentAuthUser,
  isAllowedAdminEmail,
  syncUserToNeon,
} from "@/lib/auth/session";
import { StorageUnauthorizedError } from "@/lib/storage/errors";
import { isLiveMode } from "@/lib/runtime";

export function isAdminEmail(email?: string | null) {
  return isAllowedAdminEmail(email);
}

export async function requireAuthUser() {
  const authUser = await getCurrentAuthUser({ useDemoFallback: !isLiveMode() });
  if (!authUser) {
    redirect("/auth/login");
  }

  return authUser;
}

export async function requireAppUser() {
  const appUser = await getCurrentAppUser({ useDemoFallback: !isLiveMode() });
  if (!appUser) {
    redirect("/auth/login");
  }

  return appUser;
}

export async function requireAdminUser() {
  const authUser = await requireAuthUser();
  if (!isAdminEmail(authUser.email)) {
    notFound();
  }

  const appUser = await syncUserToNeon(authUser);
  return { authUser, appUser };
}

export function requireOwnerOrAdmin(
  mediaAsset: MediaAsset,
  viewerAppUserId: string,
  viewerEmail?: string | null,
) {
  if (mediaAsset.appUserId === viewerAppUserId || isAdminEmail(viewerEmail)) {
    return true;
  }

  throw new StorageUnauthorizedError();
}
