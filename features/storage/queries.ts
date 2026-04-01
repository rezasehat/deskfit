import "server-only";

import { getStorageStatus, listUserMedia } from "@/features/storage/service";
import type { AppUser, MediaAssetKind } from "@/types";

export async function getStorageStatusQuery() {
  return getStorageStatus();
}

export async function listUserMediaQuery(input: {
  viewer: AppUser;
  viewerEmail?: string | null;
  appUserId?: string;
  kind?: MediaAssetKind;
  limit?: number;
}) {
  return listUserMedia(input);
}
