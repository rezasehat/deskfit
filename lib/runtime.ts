import type { AppMode } from "@/types";

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "DeskFit Coach";
export const ENABLE_DEMO = process.env.NEXT_PUBLIC_ENABLE_DEMO !== "false";

export const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export const hasNeonEnv = Boolean(process.env.DATABASE_URL);
export const hasDirectNeonEnv = Boolean(process.env.DATABASE_URL_DIRECT);
export const hasGoogleDriveEnv = Boolean(
  process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_OAUTH_REDIRECT_URI &&
    process.env.GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY,
);

export const GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL =
  process.env.GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL?.trim().toLowerCase() || "";
export const GOOGLE_DRIVE_APP_ROOT_NAME =
  process.env.GOOGLE_DRIVE_APP_ROOT_NAME || "DeskFit Coach Storage";
export const GOOGLE_DRIVE_MAX_UPLOAD_MB = Number(
  process.env.GOOGLE_DRIVE_MAX_UPLOAD_MB || "10",
);

export function getAppMode(): AppMode {
  if (hasSupabaseEnv && hasNeonEnv) return "live";
  if (ENABLE_DEMO) return hasNeonEnv ? "mock" : "demo";
  return "mock";
}

export function isLiveMode() {
  return getAppMode() === "live";
}

export function isDemoLikeMode() {
  return getAppMode() !== "live";
}

export function getGoogleDriveMaxUploadBytes() {
  const safeMb = Number.isFinite(GOOGLE_DRIVE_MAX_UPLOAD_MB) && GOOGLE_DRIVE_MAX_UPLOAD_MB > 0
    ? GOOGLE_DRIVE_MAX_UPLOAD_MB
    : 10;

  return Math.round(safeMb * 1024 * 1024);
}

export function isGoogleDriveConfigured() {
  return hasGoogleDriveEnv;
}
