import { buildWeeklyReview, generatePlan } from "@/lib/coach-engine";
import { createBlankOnboardingDraft } from "@/lib/defaults";
import { getTodayKey } from "@/lib/utils";
import { buildReminderPreview } from "@/services/notifications";
import type { AppState, OnboardingDraft, Profile, ProgressEntry } from "@/types";

export function mergeDraft(
  current: OnboardingDraft,
  partial: Partial<OnboardingDraft>,
): OnboardingDraft {
  return {
    ...current,
    ...partial,
    healthFlags: {
      ...current.healthFlags,
      ...partial.healthFlags,
    },
    readiness: {
      ...current.readiness,
      ...partial.readiness,
    },
    eatingPattern: {
      ...current.eatingPattern,
      ...partial.eatingPattern,
    },
    reminders: {
      ...current.reminders,
      ...partial.reminders,
      preferredBlocks:
        partial.reminders?.preferredBlocks ?? current.reminders.preferredBlocks,
    },
    equipment: partial.equipment ?? current.equipment,
  };
}

export function upsertProgressEntry(
  entries: ProgressEntry[],
  userId: string,
  date: string,
  patch: Partial<ProgressEntry>,
  fallback?: Partial<ProgressEntry>,
) {
  const current = entries.find((item) => item.userId === userId && item.date === date);
  const nextEntry: ProgressEntry = {
    id: current?.id ?? `${userId}-progress-${date}`,
    userId,
    date,
    steps: current?.steps ?? fallback?.steps ?? 0,
    energy: current?.energy ?? fallback?.energy ?? 3,
    sleepQuality: current?.sleepQuality ?? fallback?.sleepQuality ?? 3,
    painLevel: current?.painLevel ?? fallback?.painLevel ?? 2,
    sedentaryBreaksCompleted:
      current?.sedentaryBreaksCompleted ?? fallback?.sedentaryBreaksCompleted ?? 0,
    waterMl: current?.waterMl ?? fallback?.waterMl ?? 0,
    workoutsCompleted: current?.workoutsCompleted ?? fallback?.workoutsCompleted ?? 0,
    motivation: current?.motivation ?? fallback?.motivation ?? 3,
    ...current,
    ...patch,
  };

  if (current) {
    return entries.map((item) => (item.id === current.id ? nextEntry : item));
  }

  return [...entries, nextEntry];
}

export function applyActiveUser(nextState: AppState, userId: string | null): AppState {
  const profile = nextState.profiles.find((item) => item.id === userId) ?? null;
  return {
    ...nextState,
    activeUserId: userId,
    reminders: profile ? buildReminderPreview(profile.reminders) : nextState.reminders,
    onboardingDraft: profile
      ? mergeDraft(createBlankOnboardingDraft(profile.name), profile)
      : nextState.onboardingDraft,
  };
}

export function rebuildReviews(nextState: AppState): AppState {
  return {
    ...nextState,
    weeklyReviews: nextState.profiles.map((profile) =>
      buildWeeklyReview(profile, {
        mealLogs: nextState.mealLogs.filter((item) => item.userId === profile.id).slice(-21),
        workoutSessions: nextState.workoutSessions.filter((item) => item.userId === profile.id).slice(-7),
        progressEntries: nextState.progressEntries.filter((item) => item.userId === profile.id).slice(-7),
      }),
    ),
  };
}

export function replaceProfile(nextState: AppState, profile: Profile): AppState {
  const baseState = {
    ...nextState,
    profiles: [...nextState.profiles.filter((item) => item.id !== profile.id), profile],
  };
  return rebuildReviews(applyActiveUser(baseState, profile.id));
}

export function normalizeState(rawState: AppState): AppState {
  const profiles = rawState.profiles.map((profile) => ({
    ...profile,
    generatedPlan: generatePlan(profile),
  }));

  return rebuildReviews(
    applyActiveUser(
      {
        ...rawState,
        profiles,
        onboardingDraft: rawState.onboardingDraft
          ? mergeDraft(
              createBlankOnboardingDraft(rawState.onboardingDraft.name),
              rawState.onboardingDraft,
            )
          : profiles[0]
            ? mergeDraft(createBlankOnboardingDraft(profiles[0].name), profiles[0])
            : createBlankOnboardingDraft(),
      },
      rawState.activeUserId ?? profiles[0]?.id ?? null,
    ),
  );
}

export function getEffectiveDate(date?: string) {
  return date ?? getTodayKey();
}
