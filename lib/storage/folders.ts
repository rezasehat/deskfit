import type { MediaAssetKind, StorageFolderPurpose } from "@/types";

export const DRIVE_USERS_FOLDER_NAME = "users";

export const DRIVE_FOLDER_NAME_BY_PURPOSE: Record<StorageFolderPurpose, string> = {
  root: "",
  progress_photos: "progress-photos",
  meal_photos: "meal-photos",
  exports: "exports",
};

export function getFolderPurposeForKind(kind: MediaAssetKind): StorageFolderPurpose {
  if (kind === "progress_photo") return "progress_photos";
  if (kind === "meal_photo") return "meal_photos";
  return "exports";
}

export function getDeterministicStoredName(input: {
  kind: MediaAssetKind;
  appUserId: string;
  timestamp: number;
  extension: string;
}) {
  return `${input.kind}-${input.appUserId}-${input.timestamp}.${input.extension.replace(/^\./, "")}`;
}
