export type Sex = "pria" | "wanita" | "lainnya";
export type GoalType =
  | "turun-berat-badan"
  | "kurangi-lemak"
  | "tingkatkan-stamina"
  | "mulai-aktif"
  | "siap-mulai-gym"
  | "jaga-berat-badan";
export type WorkType = "kantoran" | "remote" | "hybrid" | "freelance" | "shift";
export type ReminderWindow =
  | "06:00-09:00"
  | "09:00-12:00"
  | "12:00-15:00"
  | "15:00-18:00"
  | "18:00-21:00";
export type ExperienceLevel = "never" | "sometimes" | "routine";
export type DietaryStyle = "bebas" | "high-protein" | "low-sugar" | "vegetarian";
export type FastingProtocol = "none" | "12:12" | "14:10" | "16:8";
export type FastingStatus = "recommended" | "optional" | "discouraged";
export type EquipmentOption =
  | "no-equipment"
  | "home-workout"
  | "resistance-bands"
  | "dumbbells"
  | "gym-access"
  | "treadmill-bike";
export type MealType = "sarapan" | "makan-siang" | "makan-malam" | "snack";
export type WorkoutTrack =
  | "chair"
  | "low-impact-home"
  | "beginner-home"
  | "beginner-gym"
  | "office-micro";
export type ProgramPhase =
  | "Habit Foundation"
  | "Base Activation"
  | "Capacity Build"
  | "Progressive Overload"
  | "Performance and Routine Stability"
  | "Consolidation and Maintenance Transition";
export type NotificationChannel = "system" | "water" | "movement" | "meal" | "workout";
export type AppMode = "demo" | "mock" | "live";
export type StorageProvider = "google_drive" | "mock";
export type StorageConnectionMode = "owner_drive";
export type StorageConnectionStatus = "active" | "disconnected" | "error";
export type MediaAssetKind =
  | "progress_photo"
  | "meal_photo"
  | "report_export"
  | "coach_attachment"
  | "avatar";
export type MediaVisibility = "private";
export type MediaStatus = "active" | "deleted" | "error";
export type StorageFolderPurpose =
  | "root"
  | "progress_photos"
  | "meal_photos"
  | "exports";
export type MediaAccessAction = "stream" | "download" | "delete" | "upload";
export type ReviewRecommendation =
  | "stay-the-course"
  | "reduce-intensity"
  | "increase-walking"
  | "increase-protein-focus"
  | "switch-lower-impact"
  | "unlock-next-progression";

export interface HealthFlags {
  kneePain: boolean;
  backPain: boolean;
  hypertension: boolean;
  diabetes: boolean;
  heartHistory: boolean;
  shortnessOfBreath: boolean;
  chestPain: boolean;
  dizzinessOrFainting: boolean;
  doctorRestriction: boolean;
  pregnancy: boolean;
}

export interface FitnessReadiness {
  walkMinutes: 5 | 10 | 20 | 30;
  chairStandWithoutHands: boolean;
  wallPushUp: boolean;
  exerciseExperience: ExperienceLevel;
  mobilityDifficulty: boolean;
}

export interface ReminderSettings {
  standUpReminder: boolean;
  drinkWaterReminder: boolean;
  mealReminder: boolean;
  workoutReminder: boolean;
  sleepReminder: boolean;
  weeklyCheckInReminder: boolean;
  preferredBlocks: ReminderWindow[];
}

export interface EatingPattern {
  mealsPerDay: number;
  contexts: string[];
  challenges: string[];
  dietaryStyle: DietaryStyle;
  waterIntakeLiters: number;
}

export interface OnboardingDraft {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  waistCm?: number;
  goal: GoalType;
  sittingHours: number;
  workType: WorkType;
  wakeTime: string;
  sleepTime: string;
  stressLevel: number;
  stepsAverage?: number;
  healthFlags: HealthFlags;
  readiness: FitnessReadiness;
  equipment: EquipmentOption[];
  eatingPattern: EatingPattern;
  fastingPreference: FastingProtocol;
  reminders: ReminderSettings;
  disclaimerAccepted: boolean;
}

export interface ScoreBreakdown {
  score: number;
  label: string;
  factors: string[];
}

export interface DailyTarget {
  label: string;
  target: string;
  helper: string;
}

export interface ProgramWeek {
  week: number;
  phase: ProgramPhase;
  focus: string[];
  nutritionFocus: string[];
  movementTarget: string;
  workoutSessions: number;
  estimatedWorkoutMinutes: string;
  status: "build" | "hold" | "regress";
  caution?: string;
}

export interface GeneratedPlan {
  saferTrack: boolean;
  estimatedTdee: number;
  calorieTargetRange: [number, number];
  proteinTargetRange: [number, number];
  hydrationTargetMl: number;
  reminderFrequencyMinutes: number;
  sedentaryBreakEveryMinutes: number;
  dailyMovementTarget: string;
  dailyStepTarget: number;
  workoutTrack: WorkoutTrack;
  workoutTrackLabel: string;
  fastingStatus: FastingStatus;
  fastingSuggestedProtocol: FastingProtocol;
  userTrack: string;
  warningMessage?: string;
  dailyTargets: DailyTarget[];
  weekPreview: ProgramWeek[];
}

export interface Profile extends OnboardingDraft {
  id: string;
  email?: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  generatedPlan: GeneratedPlan;
}

export interface FoodItem {
  id: string;
  name: string;
  portion: string;
  kcal: number;
  protein: number;
  fiber: number;
  category: MealType | "minuman" | "protein" | "karbo" | "sayur";
  tags: string[];
  swapSuggestions: string[];
}

export interface FoodSwapSuggestion {
  id: string;
  title: string;
  swapLabel: string;
  reason: string;
  coachNote: string;
}

export interface MealLog {
  id: string;
  userId: string;
  date: string;
  mealType: MealType;
  foodIds: string[];
  mealPhotoAssetId?: string | null;
  note?: string;
  totalKcal: number;
  totalProtein: number;
  totalFiber: number;
  metadata?: Record<string, unknown> | null;
}

export interface HydrationLog {
  id: string;
  userId: string;
  date: string;
  amountMl: number;
}

export interface Exercise {
  id: string;
  name: string;
  category: "mobility" | "strength" | "cardio" | "recovery";
  location: "home" | "gym" | "office";
  beginnerLevel: "easy" | "moderate";
  obesitySafe: boolean;
  kneeFriendly: boolean;
  backFriendly: boolean;
  duration: string;
  sets: string;
  reps: string;
  instructions: string[];
  regressionOption: string;
  progressionOption: string;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  date: string;
  workoutTrack: WorkoutTrack;
  workoutTitle: string;
  exerciseIds: string[];
  durationMin: number;
  completed: boolean;
  effort: number;
  painAfter: "better" | "same" | "worse";
}

export interface SedentaryBreakLog {
  id: string;
  userId: string;
  date: string;
  durationMin: number;
  source: string;
}

export interface DailyCheckin {
  id: string;
  userId: string;
  date: string;
  energy: number;
  pain: number;
  sleepQuality: number;
  motivation: number;
  notes?: string;
}

export interface ProgressEntry {
  id: string;
  userId: string;
  date: string;
  weightKg?: number;
  waistCm?: number;
  steps: number;
  energy: number;
  sleepQuality: number;
  painLevel: number;
  sedentaryBreaksCompleted: number;
  waterMl: number;
  workoutsCompleted: number;
  motivation: number;
  nonScaleWin?: string;
  note?: string;
  mood?: string;
  metadata?: Record<string, unknown> | null;
}

export interface WeeklyReview {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  adherenceScore: number;
  progressScore: number;
  recoveryScore: number;
  weightChange: number;
  waistChange: number;
  recommendations: ReviewRecommendation[];
  coachMessage: string;
  changeReasons: string[];
  signalSummary: string[];
  nextWeekStatus: "build" | "hold" | "regress";
  nextWeekFocus: string;
}

export interface ReminderPreview {
  id: string;
  title: string;
  description: string;
  channel: NotificationChannel;
  nextTrigger: string;
}

export interface CoachRecommendation {
  id: string;
  userId: string;
  category: string;
  status: string;
  summary: string;
  explanation: string;
  effectiveWeek: number;
}

export interface StorageConnection {
  id: string;
  provider: StorageProvider;
  mode: StorageConnectionMode;
  ownerAppUserId: string;
  googleAccountEmail: string;
  scope: string;
  rootFolderId?: string | null;
  status: StorageConnectionStatus;
  createdAt: string;
  updatedAt: string;
  lastCheckedAt?: string | null;
  lastError?: string | null;
}

export interface MediaAsset {
  id: string;
  appUserId: string;
  uploadedByAppUserId: string;
  storageProvider: StorageProvider;
  connectionId: string;
  kind: MediaAssetKind;
  driveFileId: string;
  driveParentFolderId?: string | null;
  originalName: string;
  storedName: string;
  mimeType: string;
  fileExtension?: string | null;
  sizeBytes: number;
  checksumSha256?: string | null;
  width?: number | null;
  height?: number | null;
  visibility: MediaVisibility;
  status: MediaStatus;
  createdAt: string;
  deletedAt?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface StorageFolderMap {
  id: string;
  appUserId: string;
  purpose: StorageFolderPurpose;
  driveFolderId: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAccessLog {
  id: string;
  mediaAssetId: string;
  appUserId?: string | null;
  action: MediaAccessAction;
  createdAt: string;
}

export interface AppState {
  mode: AppMode;
  activeUserId: string | null;
  profiles: Profile[];
  onboardingDraft: OnboardingDraft | null;
  mealLogs: MealLog[];
  hydrationLogs: HydrationLog[];
  workoutSessions: WorkoutSession[];
  progressEntries: ProgressEntry[];
  weeklyReviews: WeeklyReview[];
  reminders: ReminderPreview[];
  sedentaryBreakLogs?: SedentaryBreakLog[];
  dailyCheckins?: DailyCheckin[];
  coachRecommendations?: CoachRecommendation[];
}

export interface AppUser {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}
