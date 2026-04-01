import { buildFoodSwapSuggestions, generatePlan, getMealTotals } from "@/lib/coach-engine";
import { createBlankOnboardingDraft } from "@/lib/defaults";
import { createDemoState } from "@/data/demo";
import { readMockState, updateMockState, writeMockState } from "@/data/mock/store";
import {
  applyActiveUser,
  getEffectiveDate,
  mergeDraft,
  normalizeState,
  replaceProfile,
  upsertProgressEntry,
} from "@/db/repositories/state-helpers";
import type {
  AppRepository,
  AuthSyncPayload,
  DailyCheckinInput,
  MealLogInput,
  WorkoutCompletionInput,
} from "@/db/repositories/types";
import type { AppState, AppUser, Profile, WorkoutSession } from "@/types";

function profileToAppUser(profile: Profile): AppUser {
  return {
    id: profile.id,
    email: profile.email ?? `${profile.id}@demo.local`,
    fullName: profile.name,
    avatarUrl: null,
    onboardingCompleted: profile.onboardingCompleted,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

function getState() {
  return normalizeState(readMockState());
}

function persist(nextState: AppState) {
  return writeMockState(normalizeState(nextState));
}

export const mockRepository: AppRepository = {
  async getAppUser(userId) {
    const profile = getState().profiles.find((item) => item.id === userId);
    return profile ? profileToAppUser(profile) : null;
  },

  async syncUser(payload: AuthSyncPayload) {
    const currentState = getState();
    const existing = currentState.profiles.find((item) => item.id === payload.id);
    if (existing) {
      return profileToAppUser(existing);
    }

    const now = new Date().toISOString();
    const draft = createBlankOnboardingDraft(payload.fullName ?? payload.email.split("@")[0]);
    const profile: Profile = {
      ...draft,
      id: payload.id,
      email: payload.email,
      name: payload.fullName ?? draft.name,
      onboardingCompleted: false,
      createdAt: now,
      updatedAt: now,
      generatedPlan: generatePlan(draft),
    };

    const nextState = persist(
      applyActiveUser(
        {
          ...currentState,
          mode: "mock",
          profiles: [...currentState.profiles.filter((item) => item.id !== profile.id), profile],
          onboardingDraft: draft,
        },
        profile.id,
      ),
    );

    const synced = nextState.profiles.find((item) => item.id === profile.id)!;
    return profileToAppUser(synced);
  },

  async getAppState(userId) {
    const state = getState();
    const nextState = applyActiveUser(
      {
        ...state,
        mode: state.mode === "demo" ? "demo" : "mock",
      },
      userId || state.activeUserId,
    );
    return persist(nextState);
  },

  async saveOnboardingDraft(userId, draft) {
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const existingProfile = state.profiles.find((item) => item.id === userId);
        const nextDraft = mergeDraft(
          existingProfile ?? state.onboardingDraft ?? createBlankOnboardingDraft(),
          draft,
        );
        const profile =
          existingProfile &&
          ({
            ...existingProfile,
            ...nextDraft,
            updatedAt: new Date().toISOString(),
            generatedPlan: generatePlan(nextDraft),
          } as Profile);

        return applyActiveUser(
          {
            ...state,
            profiles: profile
              ? [...state.profiles.filter((item) => item.id !== userId), profile]
              : state.profiles,
            onboardingDraft: nextDraft,
          },
          userId,
        );
      }),
    );
  },

  async completeOnboarding(userId, draft) {
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const existing = state.profiles.find((item) => item.id === userId);
        const now = new Date().toISOString();
        const profile: Profile = {
          ...draft,
          id: userId,
          email: existing?.email,
          onboardingCompleted: true,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          generatedPlan: generatePlan(draft),
        };
        return replaceProfile(
          {
            ...state,
            onboardingDraft: draft,
          },
          profile,
        );
      }),
    );
  },

  async updateProfile(userId, draft) {
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const existing = state.profiles.find((item) => item.id === userId);
        if (!existing) return state;
        const merged = mergeDraft(existing, draft);
        const profile: Profile = {
          ...existing,
          ...merged,
          updatedAt: new Date().toISOString(),
          generatedPlan: generatePlan(merged),
        };
        return replaceProfile(state, profile);
      }),
    );
  },

  async addMealLog(userId, payload: MealLogInput) {
    const mealLogId = `${userId}-${getEffectiveDate(payload.date)}-${payload.mealType}-${Date.now()}`;
    const state = persist(
      updateMockState((current) => {
        const normalized = normalizeState(current);
        const date = getEffectiveDate(payload.date);
        const totals = getMealTotals(payload.foodIds);
        return {
          ...normalized,
          mealLogs: [
            ...normalized.mealLogs,
            {
              id: mealLogId,
              userId,
              date,
              mealType: payload.mealType,
              foodIds: payload.foodIds,
              mealPhotoAssetId: payload.mealPhotoAssetId ?? null,
              note: payload.note,
              metadata: payload.metadata ?? null,
              ...totals,
            },
          ],
        };
      }),
    );

    return {
      state,
      mealLogId,
    };
  },

  async updateMealLog(userId, mealLogId, payload) {
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        return {
          ...state,
          mealLogs: state.mealLogs.map((log) => {
            if (log.id !== mealLogId || log.userId !== userId) return log;
            const nextFoodIds = payload.foodIds ?? log.foodIds;
            const totals = getMealTotals(nextFoodIds);
            return {
              ...log,
              mealType: payload.mealType ?? log.mealType,
              note: payload.note ?? log.note,
              foodIds: nextFoodIds,
              mealPhotoAssetId:
                payload.mealPhotoAssetId !== undefined
                  ? payload.mealPhotoAssetId
                  : log.mealPhotoAssetId ?? null,
              metadata:
                payload.metadata !== undefined
                  ? payload.metadata
                  : log.metadata ?? null,
              ...totals,
            };
          }),
        };
      }),
    );
  },

  async deleteMealLog(userId, mealLogId) {
    return persist(
      updateMockState((current) => ({
        ...normalizeState(current),
        mealLogs: current.mealLogs.filter((log) => !(log.id === mealLogId && log.userId === userId)),
      })),
    );
  },

  async addHydrationLog(userId, amountMl, date) {
    const effectiveDate = getEffectiveDate(date);
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const existing = state.progressEntries.find(
          (item) => item.userId === userId && item.date === effectiveDate,
        );
        return {
          ...state,
          hydrationLogs: [
            ...state.hydrationLogs,
            {
              id: `hydration-${userId}-${Date.now()}`,
              userId,
              date: effectiveDate,
              amountMl,
            },
          ],
          progressEntries: upsertProgressEntry(state.progressEntries, userId, effectiveDate, {
            waterMl: (existing?.waterMl ?? 0) + amountMl,
          }),
        };
      }),
    );
  },

  async markWorkoutStarted(userId, payload) {
    const date = getEffectiveDate(payload.date);
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const profile = state.profiles.find((item) => item.id === userId);
        if (!profile) return state;
        const session: WorkoutSession = {
          id: `${userId}-workout-start-${Date.now()}`,
          userId,
          date,
          workoutTrack: profile.generatedPlan.workoutTrack,
          workoutTitle: payload.title,
          exerciseIds: [],
          durationMin: 0,
          completed: false,
          effort: 0,
          painAfter: "same",
        };
        return {
          ...state,
          workoutSessions: [...state.workoutSessions, session],
        };
      }),
    );
  },

  async markWorkoutCompleted(userId, payload: WorkoutCompletionInput) {
    const date = getEffectiveDate(payload.date);
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const profile = state.profiles.find((item) => item.id === userId);
        if (!profile) return state;
        const existing = state.progressEntries.find(
          (item) => item.userId === userId && item.date === date,
        );
        return {
          ...state,
          workoutSessions: [
            ...state.workoutSessions,
            {
              id: `${userId}-workout-${Date.now()}`,
              userId,
              date,
              workoutTrack: profile.generatedPlan.workoutTrack,
              workoutTitle: payload.title,
              exerciseIds: payload.exerciseIds,
              durationMin: payload.durationMin,
              completed: true,
              effort: payload.effort,
              painAfter: payload.painAfter,
            },
          ],
          progressEntries: upsertProgressEntry(state.progressEntries, userId, date, {
            workoutsCompleted: (existing?.workoutsCompleted ?? 0) + 1,
          }),
        };
      }),
    );
  },

  async rateWorkoutEffort(userId, sessionId, effort) {
    return persist(
      updateMockState((current) => ({
        ...normalizeState(current),
        workoutSessions: current.workoutSessions.map((session) =>
          session.id === sessionId && session.userId === userId
            ? { ...session, effort }
            : session,
        ),
      })),
    );
  },

  async logSedentaryBreak(userId, count = 1, date) {
    const effectiveDate = getEffectiveDate(date);
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        const existing = state.progressEntries.find(
          (item) => item.userId === userId && item.date === effectiveDate,
        );
        return {
          ...state,
          sedentaryBreakLogs: [
            ...(state.sedentaryBreakLogs ?? []),
            ...Array.from({ length: count }, (_, index) => ({
              id: `break-${userId}-${Date.now()}-${index}`,
              userId,
              date: effectiveDate,
              durationMin: 3,
              source: "manual",
            })),
          ],
          progressEntries: upsertProgressEntry(state.progressEntries, userId, effectiveDate, {
            sedentaryBreaksCompleted: (existing?.sedentaryBreaksCompleted ?? 0) + count,
          }),
        };
      }),
    );
  },

  async submitDailyCheckin(userId, payload: DailyCheckinInput) {
    const effectiveDate = getEffectiveDate(payload.date);
    return persist(
      updateMockState((current) => {
        const state = normalizeState(current);
        return {
          ...state,
          dailyCheckins: [
            ...(state.dailyCheckins ?? []),
            {
              id: `checkin-${userId}-${Date.now()}`,
              userId,
              date: effectiveDate,
              energy: payload.energy ?? 3,
              pain: payload.painLevel ?? 2,
              sleepQuality: payload.sleepQuality ?? 3,
              motivation: payload.motivation ?? 3,
              notes: payload.note,
            },
          ],
          progressEntries: upsertProgressEntry(state.progressEntries, userId, effectiveDate, {
            energy: payload.energy,
            painLevel: payload.painLevel,
            sleepQuality: payload.sleepQuality,
            motivation: payload.motivation,
            mood: payload.mood,
            note: payload.note,
            weightKg: payload.weightKg,
            waistCm: payload.waistCm,
            steps: payload.steps,
            nonScaleWin: payload.nonScaleWin,
          }),
        };
      }),
    );
  },

  async upsertProgressEntry(userId, payload) {
    const effectiveDate = getEffectiveDate(payload.date);
    return persist(
      updateMockState((current) => ({
        ...normalizeState(current),
        progressEntries: upsertProgressEntry(normalizeState(current).progressEntries, userId, effectiveDate, payload),
      })),
    );
  },

  async getDailyNutritionSummary(userId, date) {
    const state = getState();
    const meals = state.mealLogs.filter((item) => item.userId === userId && item.date === date);
    const waterMl = state.hydrationLogs
      .filter((item) => item.userId === userId && item.date === date)
      .reduce((sum, item) => sum + item.amountMl, 0);
    return meals.reduce(
      (acc, meal) => ({
        kcal: acc.kcal + meal.totalKcal,
        protein: acc.protein + meal.totalProtein,
        fiber: acc.fiber + meal.totalFiber,
        waterMl,
      }),
      { kcal: 0, protein: 0, fiber: 0, waterMl },
    );
  },

  async getMealRecommendations(_userId, selectedFoodIds) {
    return {
      suggestions: buildFoodSwapSuggestions(selectedFoodIds),
    };
  },
};

export function resetMockRepositoryState() {
  return writeMockState(createDemoState());
}
