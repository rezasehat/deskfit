import type { MediaAsset, AppUser } from "@/types";
import {
  isAdminEmail as isAdminEmailFromGuards,
  requireAppUser as requireAppUserFromGuards,
  requireAdminUser,
} from "@/lib/auth/guards";

export function isAdminEmail(email?: string | null) {
  return isAdminEmailFromGuards(email);
}

export function canAccessMediaAsset(viewer: AppUser, asset: MediaAsset, viewerEmail?: string | null) {
  return asset.appUserId === viewer.id || isAdminEmail(viewerEmail ?? viewer.email);
}

export async function requireAppUser() {
  return requireAppUserFromGuards();
}

export async function requireAdminEmail() {
  return requireAdminUser();
}
