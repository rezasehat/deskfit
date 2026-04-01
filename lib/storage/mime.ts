import type { MediaAssetKind } from "@/types";
import { getGoogleDriveMaxUploadBytes } from "@/lib/runtime";
import { StorageValidationError } from "@/lib/storage/errors";

export const allowedMimeByKind: Record<MediaAssetKind, string[]> = {
  progress_photo: ["image/jpeg", "image/png", "image/webp"],
  meal_photo: ["image/jpeg", "image/png", "image/webp"],
  report_export: ["application/pdf", "text/csv"],
  coach_attachment: ["application/pdf"],
  avatar: ["image/jpeg", "image/png", "image/webp"],
};

const extensionByMime: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "text/csv": "csv",
};

export function getExtensionFromMime(mimeType: string) {
  return extensionByMime[mimeType] ?? null;
}

export function sanitizeFileName(name: string) {
  const cleaned = name
    .replace(/^.*[\\/]/, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleaned || "upload";
}

export function validateUploadInput(
  kind: MediaAssetKind,
  mimeType: string,
  sizeBytes: number,
) {
  const allowed = allowedMimeByKind[kind] ?? [];
  if (!allowed.includes(mimeType)) {
    throw new StorageValidationError("Jenis file belum didukung untuk kategori ini.");
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new StorageValidationError("File kosong tidak bisa diunggah.");
  }

  if (sizeBytes > getGoogleDriveMaxUploadBytes()) {
    throw new StorageValidationError("Ukuran file melebihi batas upload saat ini.");
  }

  if (mimeType === "image/svg+xml" || mimeType === "text/html") {
    throw new StorageValidationError("Jenis file ini belum diizinkan untuk upload.");
  }
}
