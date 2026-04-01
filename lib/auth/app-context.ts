import "server-only";

import { redirect } from "next/navigation";
import { getAppRepository } from "@/db/repositories";
import { createBlankOnboardingDraft } from "@/lib/defaults";
import { getDefaultDemoUserId } from "@/lib/auth/demo";
import {
  getCurrentAppUser,
  getCurrentAuthUser,
  requireAuth,
  requireCompletedOnboarding,
  syncUserToNeon,
} from "@/lib/auth/session";
import { getAppMode } from "@/lib/runtime";
import type { AppState } from "@/types";

function buildEmptyState(mode: AppState["mode"]): AppState {
  return {
    mode,
    activeUserId: null,
    profiles: [],
    onboardingDraft: createBlankOnboardingDraft(),
    mealLogs: [],
    hydrationLogs: [],
    workoutSessions: [],
    progressEntries: [],
    weeklyReviews: [],
    reminders: [],
    sedentaryBreakLogs: [],
    dailyCheckins: [],
    coachRecommendations: [],
  };
}

function buildPublicDemoState(state: AppState, mode: AppState["mode"]): AppState {
  return {
    ...state,
    mode,
    activeUserId: null,
    onboardingDraft: createBlankOnboardingDraft(),
    reminders: [],
  };
}

export async function getServerAppContext(options?: {
  publicView?: boolean;
  requireAuth?: boolean;
  requireCompletedOnboarding?: boolean;
}) {
  const mode = getAppMode();
  const repository = getAppRepository();

  if (options?.requireCompletedOnboarding) {
    const { appUser } = await requireCompletedOnboarding();
    return {
      mode,
      appUser,
      state: await repository.getAppState(appUser.id),
      isAuthenticated: true,
    };
  }

  if (options?.requireAuth) {
    const { appUser } = await requireAuth();
    return {
      mode,
      appUser,
      state: await repository.getAppState(appUser.id),
      isAuthenticated: true,
    };
  }

  if (options?.publicView) {
    const appUser = await getCurrentAppUser();
    if (!appUser) {
      if (mode !== "live") {
        const demoUserId = getDefaultDemoUserId();
        if (demoUserId) {
          return {
            mode,
            appUser: null,
            state: buildPublicDemoState(await repository.getAppState(demoUserId), mode),
            isAuthenticated: false,
          };
        }
      }

      return {
        mode,
        appUser: null,
        state: buildEmptyState(mode),
        isAuthenticated: false,
      };
    }

    return {
      mode,
      appUser,
      state: await repository.getAppState(appUser.id),
      isAuthenticated: true,
    };
  }

  const authUser = await getCurrentAuthUser({ useDemoFallback: mode !== "live" });
  if (!authUser) {
    return {
      mode,
      appUser: null,
      state: buildEmptyState(mode),
      isAuthenticated: false,
    };
  }

  const appUser = await syncUserToNeon(authUser);

  if (options?.requireCompletedOnboarding && !appUser.onboardingCompleted) {
    redirect("/onboarding");
  }

  return {
    mode,
    appUser,
    state: await repository.getAppState(appUser.id),
    isAuthenticated: true,
  };
}
