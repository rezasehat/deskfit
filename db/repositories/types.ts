import type {
  AppState,
  AppUser,
  MealLog,
  OnboardingDraft,
  ProgressEntry,
  WorkoutSession,
} from "@/types";

export interface AuthSyncPayload {
  id: string;
  email: string;
  fullName?: string | null;
  avatarUrl?: string | null;
}

export interface MealLogInput {
  mealType: MealLog["mealType"];
  foodIds: string[];
  note?: string;
  mealPhotoAssetId?: string | null;
  metadata?: Record<string, unknown> | null;
  date?: string;
}

export interface AddMealLogResult {
  state: AppState;
  mealLogId: string;
}

export interface WorkoutCompletionInput {
  durationMin: number;
  effort: number;
  painAfter: WorkoutSession["painAfter"];
  title: string;
  exerciseIds: string[];
  date?: string;
}

export interface DailyCheckinInput {
  energy?: number;
  painLevel?: number;
  sleepQuality?: number;
  motivation?: number;
  mood?: string;
  note?: string;
  weightKg?: number;
  waistCm?: number;
  steps?: number;
  nonScaleWin?: string;
  date?: string;
}

export interface MealRecommendationResult {
  suggestions: Array<{
    id: string;
    title: string;
    swapLabel: string;
    reason: string;
    coachNote: string;
  }>;
}

export interface AppRepository {
  getAppUser(userId: string): Promise<AppUser | null>;
  syncUser(payload: AuthSyncPayload): Promise<AppUser>;
  getAppState(userId: string): Promise<AppState>;
  saveOnboardingDraft(userId: string, draft: Partial<OnboardingDraft>): Promise<AppState>;
  completeOnboarding(userId: string, draft: OnboardingDraft): Promise<AppState>;
  updateProfile(userId: string, draft: Partial<OnboardingDraft>): Promise<AppState>;
  addMealLog(userId: string, payload: MealLogInput): Promise<AddMealLogResult>;
  updateMealLog(userId: string, mealLogId: string, payload: Partial<MealLogInput>): Promise<AppState>;
  deleteMealLog(userId: string, mealLogId: string): Promise<AppState>;
  addHydrationLog(userId: string, amountMl: number, date?: string): Promise<AppState>;
  markWorkoutStarted(userId: string, payload: { title: string; date?: string }): Promise<AppState>;
  markWorkoutCompleted(userId: string, payload: WorkoutCompletionInput): Promise<AppState>;
  rateWorkoutEffort(userId: string, sessionId: string, effort: number): Promise<AppState>;
  logSedentaryBreak(userId: string, count?: number, date?: string): Promise<AppState>;
  submitDailyCheckin(userId: string, payload: DailyCheckinInput): Promise<AppState>;
  upsertProgressEntry(userId: string, payload: Partial<ProgressEntry> & { date?: string }): Promise<AppState>;
  getDailyNutritionSummary(userId: string, date: string): Promise<{
    kcal: number;
    protein: number;
    fiber: number;
    waterMl: number;
  }>;
  getMealRecommendations(userId: string, selectedFoodIds: string[]): Promise<MealRecommendationResult>;
}
