import "server-only";

import { redirect } from "next/navigation";
import { getAppRepository } from "@/db/repositories";
import { getDefaultDemoUserId, getDemoUserIdFromCookies } from "@/lib/auth/demo";
import {
  GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL,
  hasSupabaseEnv,
  isLiveMode,
} from "@/lib/runtime";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName?: string | null;
  avatarUrl?: string | null;
}

function mapSupabaseUser(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): AuthenticatedUser | null {
  if (!user.email) return null;

  return {
    id: user.id,
    email: user.email,
    fullName:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : null,
    avatarUrl:
      typeof user.user_metadata?.avatar_url === "string"
        ? user.user_metadata.avatar_url
        : null,
  };
}

export async function getCurrentAuthUser(options?: { useDemoFallback?: boolean }) {
  if (isLiveMode() && hasSupabaseEnv) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? mapSupabaseUser(user) : null;
  }

  const repository = getAppRepository();
  const currentUserId =
    (await getDemoUserIdFromCookies()) ??
    (options?.useDemoFallback ? getDefaultDemoUserId() : null);

  if (!currentUserId) return null;

  const appUser = await repository.getAppUser(currentUserId);
  if (!appUser) return null;

  return {
    id: appUser.id,
    email: appUser.email,
    fullName: appUser.fullName,
    avatarUrl: appUser.avatarUrl,
  };
}

export async function syncUserToNeon(user: AuthenticatedUser) {
  const repository = getAppRepository();
  return repository.syncUser({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
  });
}

export async function getCurrentAppUser(options?: { useDemoFallback?: boolean }) {
  const repository = getAppRepository();
  const authUser = await getCurrentAuthUser(options);
  if (!authUser) return null;

  const existing = await repository.getAppUser(authUser.id);
  if (existing) {
    return existing;
  }

  return syncUserToNeon(authUser);
}

export async function requireAuth() {
  const authUser = await getCurrentAuthUser({ useDemoFallback: !isLiveMode() });

  if (!authUser) {
    redirect("/auth/login");
  }

  const appUser = await syncUserToNeon(authUser);
  return { authUser, appUser };
}

export async function requireAppUser() {
  const { appUser } = await requireAuth();
  return appUser;
}

export function isAllowedAdminEmail(email?: string | null) {
  if (!GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL) {
    return !isLiveMode();
  }

  return email?.trim().toLowerCase() === GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL;
}

export async function requireAdminEmail() {
  const { authUser, appUser } = await requireAuth();

  if (!isAllowedAdminEmail(authUser.email)) {
    redirect("/profil");
  }

  return { authUser, appUser };
}

export async function requireCompletedOnboarding() {
  const { authUser, appUser } = await requireAuth();

  if (!appUser.onboardingCompleted) {
    redirect("/onboarding");
  }

  return { authUser, appUser };
}
