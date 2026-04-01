"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { exerciseLibrary } from "@/data/exercises";
import { foodItems } from "@/data/foods";
import { createBlankOnboardingDraft } from "@/lib/defaults";
import { mergeDraft } from "@/db/repositories/state-helpers";
import type {
  AppMode,
  AppState,
  AppUser,
  MealLog,
  OnboardingDraft,
  Profile,
  WorkoutSession,
} from "@/types";

interface CompleteWorkoutInput {
  durationMin: number;
  effort: number;
  painAfter: WorkoutSession["painAfter"];
  title: string;
  exerciseIds: string[];
}

interface DailyCheckInInput {
  energy?: number;
  sleepQuality?: number;
  painLevel?: number;
  motivation?: number;
  mood?: string;
  note?: string;
  weightKg?: number;
  waistCm?: number;
  steps?: number;
  nonScaleWin?: string;
}

interface AppStoreProviderProps {
  children: React.ReactNode;
  initialState?: AppState;
  initialAppUser?: AppUser | null;
  initialMode?: AppMode;
}

interface AppStoreContextValue {
  state: AppState;
  appUser: AppUser | null;
  isReady: boolean;
  activeProfile: Profile | null;
  foodItems: typeof foodItems;
  exerciseLibrary: typeof exerciseLibrary;
  selectProfile: (userId: string) => Promise<void>;
  startDemo: (userId?: string) => Promise<void>;
  createLocalUser: (payload: { name: string; email: string; password?: string }) => Promise<void>;
  loginLocal: (payload: { email: string; password?: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  saveOnboardingDraft: (partial: Partial<OnboardingDraft>) => void;
  resetOnboardingDraft: () => void;
  completeOnboarding: (draft: OnboardingDraft) => Promise<void>;
  updateProfile: (partial: Partial<OnboardingDraft>) => void;
  logMeal: (payload: {
    mealType: MealLog["mealType"];
    foodIds: string[];
    note?: string;
    date?: string;
  }) => Promise<string | null>;
  addHydration: (amountMl: number, date?: string) => Promise<void>;
  logMovementBreak: (count?: number, date?: string) => Promise<void>;
  completeWorkout: (payload: CompleteWorkoutInput, date?: string) => Promise<void>;
  saveDailyCheckIn: (payload: DailyCheckInInput, date?: string) => Promise<void>;
  exportData: () => string;
  resetToDemo: () => Promise<void>;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function createEmptyState(mode: AppMode): AppState {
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

interface ApiStateResponse {
  ok: boolean;
  error?: string;
  state?: AppState;
  appUser?: AppUser | null;
  mealLogId?: string;
}

async function readApiState(
  url: string,
  init?: RequestInit,
): Promise<ApiStateResponse> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "same-origin",
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as ApiStateResponse;
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error ?? "Terjadi kendala saat sinkronisasi data.");
  }

  return payload;
}

export function AppStoreProvider({
  children,
  initialState,
  initialAppUser = null,
  initialMode = "demo",
}: AppStoreProviderProps) {
  const router = useRouter();
  const [state, setState] = useState<AppState>(() => initialState ?? createEmptyState(initialMode));
  const [appUser, setAppUser] = useState<AppUser | null>(initialAppUser);
  const onboardingDraftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profileUpdateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isReady = true;

  useEffect(() => {
    return () => {
      if (onboardingDraftTimer.current) {
        clearTimeout(onboardingDraftTimer.current);
      }
      if (profileUpdateTimer.current) {
        clearTimeout(profileUpdateTimer.current);
      }
    };
  }, []);

  const activeProfile = useMemo(
    () => state.profiles.find((item) => item.id === state.activeUserId) ?? null,
    [state.activeUserId, state.profiles],
  );

  const applyResponse = useCallback(
    (payload: ApiStateResponse, shouldRefresh = false) => {
      if (payload.state) {
        setState(payload.state);
      }
      if (payload.appUser !== undefined) {
        setAppUser(payload.appUser ?? null);
      }
      if (shouldRefresh) {
        router.refresh();
      }
    },
    [router],
  );

  const scheduleDraftSync = useCallback((draft: OnboardingDraft) => {
    if (onboardingDraftTimer.current) {
      clearTimeout(onboardingDraftTimer.current);
    }

    onboardingDraftTimer.current = setTimeout(() => {
      void readApiState("/api/onboarding/draft", {
        method: "POST",
        body: JSON.stringify(draft),
      }).catch((error) => {
        console.warn("Failed to sync onboarding draft", error);
      });
    }, 350);
  }, []);

  const scheduleProfileSync = useCallback(
    (draft: OnboardingDraft) => {
      if (profileUpdateTimer.current) {
        clearTimeout(profileUpdateTimer.current);
      }

      profileUpdateTimer.current = setTimeout(() => {
        void readApiState("/api/profile", {
          method: "POST",
          body: JSON.stringify(draft),
        })
          .then((payload) => applyResponse(payload))
          .catch((error) => {
            console.warn("Failed to sync profile update", error);
          });
      }, 350);
    },
    [applyResponse],
  );

  const selectProfile = useCallback(
    async (userId: string) => {
      if (state.mode === "live") {
        setState((current) => ({
          ...current,
          activeUserId: userId,
        }));
        return;
      }

      const payload = await readApiState("/api/auth/demo-select", {
        method: "POST",
        body: JSON.stringify({ userId }),
      });
      applyResponse(payload, true);
    },
    [applyResponse, state.mode],
  );

  const startDemo = useCallback(
    async (userId?: string) => {
      const payload = await readApiState("/api/auth/demo-select", {
        method: "POST",
        body: JSON.stringify({ userId }),
      });
      applyResponse(payload, true);
    },
    [applyResponse],
  );

  const createLocalUser = useCallback(
    async (payload: { name: string; email: string; password?: string }) => {
      const response = await readApiState("/api/auth/demo-register", {
        method: "POST",
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          password: payload.password ?? "deskfit-demo",
        }),
      });
      applyResponse(response, true);
    },
    [applyResponse],
  );

  const loginLocal = useCallback(
    async (payload: { email: string; password?: string }) => {
      try {
        const response = await readApiState("/api/auth/demo-login", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        applyResponse(response, true);
        return true;
      } catch (error) {
        console.warn("Failed to login demo user", error);
        return false;
      }
    },
    [applyResponse],
  );

  const logout = useCallback(async () => {
    await readApiState("/api/auth/logout", {
      method: "POST",
      body: JSON.stringify({}),
    }).catch(() => ({ ok: true }));

    setAppUser(null);
    setState(createEmptyState(state.mode));
    router.refresh();
  }, [router, state.mode]);

  const saveOnboardingDraft = useCallback(
    (partial: Partial<OnboardingDraft>) => {
      setState((current) => {
        const baseDraft =
          current.onboardingDraft ?? activeProfile ?? createBlankOnboardingDraft();
        const nextDraft = mergeDraft(baseDraft, partial);
        scheduleDraftSync(nextDraft);
        return {
          ...current,
          onboardingDraft: nextDraft,
        };
      });
    },
    [activeProfile, scheduleDraftSync],
  );

  const resetOnboardingDraft = useCallback(() => {
    setState((current) => ({
      ...current,
      onboardingDraft: activeProfile
        ? mergeDraft(createBlankOnboardingDraft(activeProfile.name), activeProfile)
        : createBlankOnboardingDraft(),
    }));
  }, [activeProfile]);

  const completeOnboarding = useCallback(
    async (draft: OnboardingDraft) => {
      const payload = await readApiState("/api/onboarding/complete", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      applyResponse(payload, true);
    },
    [applyResponse],
  );

  const updateProfile = useCallback(
    (partial: Partial<OnboardingDraft>) => {
      setState((current) => {
        if (!current.activeUserId) return current;
        const profile = current.profiles.find((item) => item.id === current.activeUserId);
        if (!profile) return current;

        const nextDraft = mergeDraft(profile, partial);
        scheduleProfileSync(nextDraft);

        return {
          ...current,
          profiles: current.profiles.map((item) =>
            item.id === profile.id
              ? {
                  ...item,
                  ...nextDraft,
                  generatedPlan: item.generatedPlan,
                }
              : item,
          ),
          onboardingDraft: nextDraft,
        };
      });
    },
    [scheduleProfileSync],
  );

  const logMeal = useCallback(
    async (payload: { mealType: MealLog["mealType"]; foodIds: string[]; note?: string; date?: string }) => {
      const response = await readApiState("/api/meals", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      applyResponse(response);
      return response.mealLogId ?? null;
    },
    [applyResponse],
  );

  const addHydration = useCallback(
    async (amountMl: number, date?: string) => {
      const response = await readApiState("/api/hydration", {
        method: "POST",
        body: JSON.stringify({ amountMl, date }),
      });
      applyResponse(response);
    },
    [applyResponse],
  );

  const logMovementBreak = useCallback(
    async (count = 1, date?: string) => {
      const response = await readApiState("/api/breaks", {
        method: "POST",
        body: JSON.stringify({ count, date }),
      });
      applyResponse(response);
    },
    [applyResponse],
  );

  const completeWorkout = useCallback(
    async (payload: CompleteWorkoutInput, date?: string) => {
      const response = await readApiState("/api/workouts/session", {
        method: "POST",
        body: JSON.stringify({
          action: "complete",
          ...payload,
          date,
        }),
      });
      applyResponse(response);
    },
    [applyResponse],
  );

  const saveDailyCheckIn = useCallback(
    async (payload: DailyCheckInInput, date?: string) => {
      const response = await readApiState("/api/checkins", {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          date,
        }),
      });
      applyResponse(response);
    },
    [applyResponse],
  );

  const exportData = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const resetToDemo = useCallback(async () => {
    if (state.mode === "live") {
      setState(createEmptyState("live"));
      return;
    }

    const response = await readApiState("/api/auth/demo-reset", {
      method: "POST",
      body: JSON.stringify({}),
    });
    applyResponse(response, true);
  }, [applyResponse, state.mode]);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      state,
      appUser,
      isReady,
      activeProfile,
      foodItems,
      exerciseLibrary,
      selectProfile,
      startDemo,
      createLocalUser,
      loginLocal,
      logout,
      saveOnboardingDraft,
      resetOnboardingDraft,
      completeOnboarding,
      updateProfile,
      logMeal,
      addHydration,
      logMovementBreak,
      completeWorkout,
      saveDailyCheckIn,
      exportData,
      resetToDemo,
    }),
    [
      activeProfile,
      addHydration,
      appUser,
      completeOnboarding,
      completeWorkout,
      createLocalUser,
      exportData,
      isReady,
      logMeal,
      logMovementBreak,
      loginLocal,
      logout,
      resetOnboardingDraft,
      resetToDemo,
      saveDailyCheckIn,
      saveOnboardingDraft,
      selectProfile,
      startDemo,
      state,
      updateProfile,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore() {
  const context = useContext(AppStoreContext);

  if (!context) {
    throw new Error("useAppStore must be used within AppStoreProvider");
  }

  return context;
}
