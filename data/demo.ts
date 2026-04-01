import { foodItems } from "@/data/foods";
import { buildWeeklyReview, generatePlan, getMealTotals } from "@/lib/coach-engine";
import { addDays, getTodayKey } from "@/lib/utils";
import { buildReminderPreview } from "@/services/notifications";
import type {
  AppState,
  MealLog,
  OnboardingDraft,
  Profile,
  ProgressEntry,
  ReminderSettings,
  WorkoutSession,
} from "@/types";

const baseReminders: ReminderSettings = {
  standUpReminder: true,
  drinkWaterReminder: true,
  mealReminder: true,
  workoutReminder: true,
  sleepReminder: true,
  weeklyCheckInReminder: true,
  preferredBlocks: ["09:00-12:00", "15:00-18:00"],
};

const personaDrafts: Array<OnboardingDraft & { id: string; email: string }> = [
  {
    id: "demo-rani",
    email: "rani.demo@deskfit.id",
    name: "Rani",
    age: 34,
    sex: "wanita",
    heightCm: 158,
    weightKg: 94,
    waistCm: 104,
    goal: "turun-berat-badan",
    sittingHours: 10,
    workType: "kantoran",
    wakeTime: "06:00",
    sleepTime: "22:30",
    stressLevel: 4,
    stepsAverage: 2400,
    healthFlags: {
      kneePain: true,
      backPain: false,
      hypertension: true,
      diabetes: false,
      heartHistory: false,
      shortnessOfBreath: false,
      chestPain: false,
      dizzinessOrFainting: false,
      doctorRestriction: false,
      pregnancy: false,
    },
    readiness: {
      walkMinutes: 10,
      chairStandWithoutHands: false,
      wallPushUp: false,
      exerciseExperience: "never",
      mobilityDifficulty: true,
    },
    equipment: ["no-equipment", "home-workout"],
    eatingPattern: {
      mealsPerDay: 3,
      contexts: ["Kantor", "Delivery", "Rumah"],
      challenges: ["Ngemil", "Kopi susu", "Lembur"],
      dietaryStyle: "bebas",
      waterIntakeLiters: 1.4,
    },
    fastingPreference: "none",
    reminders: baseReminders,
    disclaimerAccepted: true,
  },
  {
    id: "demo-adit",
    email: "adit.demo@deskfit.id",
    name: "Adit",
    age: 29,
    sex: "pria",
    heightCm: 172,
    weightKg: 86,
    waistCm: 95,
    goal: "siap-mulai-gym",
    sittingHours: 8,
    workType: "remote",
    wakeTime: "05:45",
    sleepTime: "23:15",
    stressLevel: 3,
    stepsAverage: 4800,
    healthFlags: {
      kneePain: false,
      backPain: true,
      hypertension: false,
      diabetes: false,
      heartHistory: false,
      shortnessOfBreath: false,
      chestPain: false,
      dizzinessOrFainting: false,
      doctorRestriction: false,
      pregnancy: false,
    },
    readiness: {
      walkMinutes: 20,
      chairStandWithoutHands: true,
      wallPushUp: true,
      exerciseExperience: "sometimes",
      mobilityDifficulty: false,
    },
    equipment: ["gym-access", "dumbbells", "treadmill-bike"],
    eatingPattern: {
      mealsPerDay: 3,
      contexts: ["Rumah", "Kantor", "Restoran"],
      challenges: ["Makan malam besar", "Kopi susu"],
      dietaryStyle: "high-protein",
      waterIntakeLiters: 1.8,
    },
    fastingPreference: "12:12",
    reminders: {
      ...baseReminders,
      preferredBlocks: ["06:00-09:00", "18:00-21:00"],
    },
    disclaimerAccepted: true,
  },
  {
    id: "demo-maya",
    email: "maya.demo@deskfit.id",
    name: "Maya",
    age: 31,
    sex: "wanita",
    heightCm: 165,
    weightKg: 59,
    waistCm: 76,
    goal: "tingkatkan-stamina",
    sittingHours: 11,
    workType: "freelance",
    wakeTime: "07:00",
    sleepTime: "23:45",
    stressLevel: 4,
    stepsAverage: 1900,
    healthFlags: {
      kneePain: false,
      backPain: true,
      hypertension: false,
      diabetes: false,
      heartHistory: false,
      shortnessOfBreath: false,
      chestPain: false,
      dizzinessOrFainting: false,
      doctorRestriction: false,
      pregnancy: false,
    },
    readiness: {
      walkMinutes: 10,
      chairStandWithoutHands: true,
      wallPushUp: false,
      exerciseExperience: "never",
      mobilityDifficulty: true,
    },
    equipment: ["no-equipment", "home-workout"],
    eatingPattern: {
      mealsPerDay: 3,
      contexts: ["Rumah", "Delivery", "Kantor"],
      challenges: ["Kopi susu", "Stress eating", "Lembur"],
      dietaryStyle: "low-sugar",
      waterIntakeLiters: 1.3,
    },
    fastingPreference: "none",
    reminders: {
      ...baseReminders,
      preferredBlocks: ["09:00-12:00", "18:00-21:00"],
    },
    disclaimerAccepted: true,
  },
];

function createProfile(draft: OnboardingDraft & { id: string; email: string }): Profile {
  const now = new Date().toISOString();
  return {
    ...draft,
    id: draft.id,
    email: draft.email,
    onboardingCompleted: true,
    createdAt: now,
    updatedAt: now,
    generatedPlan: generatePlan(draft),
  };
}

function profileToDraft(profile: Profile): OnboardingDraft {
  return {
    name: profile.name,
    age: profile.age,
    sex: profile.sex,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    waistCm: profile.waistCm,
    goal: profile.goal,
    sittingHours: profile.sittingHours,
    workType: profile.workType,
    wakeTime: profile.wakeTime,
    sleepTime: profile.sleepTime,
    stressLevel: profile.stressLevel,
    stepsAverage: profile.stepsAverage,
    healthFlags: profile.healthFlags,
    readiness: profile.readiness,
    equipment: profile.equipment,
    eatingPattern: profile.eatingPattern,
    fastingPreference: profile.fastingPreference,
    reminders: profile.reminders,
    disclaimerAccepted: profile.disclaimerAccepted,
  };
}

function createMealLog(
  userId: string,
  date: string,
  mealType: MealLog["mealType"],
  foodIds: string[],
  note?: string,
): MealLog {
  const totals = getMealTotals(foodIds);
  return {
    id: `${userId}-${date}-${mealType}`,
    userId,
    date,
    mealType,
    foodIds,
    note,
    ...totals,
  };
}

function createProgressSeries(profile: Profile): ProgressEntry[] {
  const start = addDays(new Date(getTodayKey()), -6);
  const entries: ProgressEntry[] = [];

  for (let index = 0; index < 7; index += 1) {
    const date = addDays(start, index).toISOString().slice(0, 10);
    const isRani = profile.id === "demo-rani";
    const isMaya = profile.id === "demo-maya";
    entries.push({
      id: `${profile.id}-progress-${date}`,
      userId: profile.id,
      date,
      weightKg: roundNumber(
        profile.weightKg - (isRani ? index * 0.12 : isMaya ? index * 0.02 : index * 0.09),
      ),
      waistCm: roundNumber(
        (profile.waistCm ?? 95) - (isRani ? index * 0.18 : isMaya ? index * 0.08 : index * 0.12),
      ),
      steps: (profile.stepsAverage ?? 2500) + index * (isRani ? 180 : isMaya ? 320 : 260),
      energy: isRani ? 2.5 + index * 0.12 : isMaya ? 2.7 + index * 0.18 : 3 + index * 0.14,
      sleepQuality: isRani ? 2.8 + index * 0.08 : isMaya ? 2.6 + index * 0.14 : 3.1 + index * 0.1,
      painLevel: isRani ? 3.4 - index * 0.08 : isMaya ? 2.8 - index * 0.08 : 2.3 - index * 0.06,
      sedentaryBreaksCompleted: isRani ? 3 + index : isMaya ? 2 + index : 4 + index,
      waterMl: isRani ? 1500 + index * 120 : isMaya ? 1300 + index * 150 : 1800 + index * 130,
      workoutsCompleted: index % 2 === 0 ? 1 : 0,
      motivation: isRani ? 2 + index * 0.12 : isMaya ? 3 + index * 0.16 : 3.2 + index * 0.12,
      nonScaleWin:
        index === 5
          ? isMaya
            ? "Badan terasa lebih enak saat bangun pagi dan leher tidak terlalu kaku"
            : "Tidak ngos-ngosan saat naik tangga kantor"
          : undefined,
      note: index === 6 ? "Minggu ini lebih stabil dibanding sebelumnya." : undefined,
      mood: isMaya ? (index >= 4 ? "Lebih ringan" : "Agak lelah") : index >= 4 ? "Lumayan fokus" : "Butuh gerak",
    });
  }

  return entries;
}

function createWorkoutSeries(profile: Profile, progressEntries: ProgressEntry[]): WorkoutSession[] {
  return progressEntries
    .filter((entry, index) => index % 2 === 0)
    .map((entry, index) => ({
      id: `${profile.id}-workout-${entry.date}`,
      userId: profile.id,
      date: entry.date,
      workoutTrack: profile.generatedPlan.workoutTrack,
      workoutTitle: profile.generatedPlan.workoutTrackLabel,
      exerciseIds:
        profile.generatedPlan.workoutTrack === "beginner-gym"
          ? ["treadmill-walk", "leg-press-light", "seated-row-machine", "mobility-cool-down"]
          : profile.id === "demo-maya"
            ? ["desk-neck-stretch", "seated-march", "mobility-cool-down", "wall-push-up"]
          : ["seated-march", "sit-to-stand", "wall-push-up", "mobility-cool-down"],
      durationMin: profile.generatedPlan.workoutTrack === "beginner-gym" ? 28 : 15,
      completed: true,
      effort: profile.id === "demo-rani" ? 5 + index : 6 + index,
      painAfter: profile.id === "demo-rani" && index === 0 ? "same" : "better",
    }));
}

function createMealSeries(profile: Profile, progressEntries: ProgressEntry[]): MealLog[] {
  return progressEntries.flatMap((entry, index) => {
    const isRani = profile.id === "demo-rani";
    const isMaya = profile.id === "demo-maya";
    return [
      createMealLog(
        profile.id,
        entry.date,
        "sarapan",
        isRani
          ? ["kopi-susu", "roti-gandum", "telur"]
          : isMaya
            ? ["kopi-susu", "pisang"]
            : ["oatmeal", "yogurt", "pisang"],
      ),
      createMealLog(
        profile.id,
        entry.date,
        "makan-siang",
        isRani
          ? index % 2 === 0
            ? ["nasi-putih", "ayam-geprek"]
            : ["nasi-merah", "ayam-bakar", "tempe"]
          : isMaya
            ? ["gado-gado", "telur"]
          : ["nasi-merah", "ayam-bakar", "gado-gado"],
      ),
      createMealLog(
        profile.id,
        entry.date,
        "makan-malam",
        isRani ? ["bakso", "gorengan"] : isMaya ? ["soto-ayam", "apel"] : ["ikan-bakar", "tempe", "apel"],
      ),
    ];
  });
}

function roundNumber(value: number) {
  return Math.round(value * 10) / 10;
}

export function createDemoState(): AppState {
  const profiles = personaDrafts.map(createProfile);
  const progressEntries = profiles.flatMap(createProgressSeries);
  const workoutSessions = profiles.flatMap((profile) =>
    createWorkoutSeries(
      profile,
      progressEntries.filter((entry) => entry.userId === profile.id),
    ),
  );
  const mealLogs = profiles.flatMap((profile) =>
    createMealSeries(
      profile,
      progressEntries.filter((entry) => entry.userId === profile.id),
    ),
  );
  const hydrationLogs = progressEntries.map((entry) => ({
    id: `hydration-${entry.userId}-${entry.date}`,
    userId: entry.userId,
    date: entry.date,
    amountMl: entry.waterMl,
  }));
  const weeklyReviews = profiles.map((profile) =>
    buildWeeklyReview(profile, {
      mealLogs: mealLogs.filter((item) => item.userId === profile.id),
      workoutSessions: workoutSessions.filter((item) => item.userId === profile.id),
      progressEntries: progressEntries.filter((item) => item.userId === profile.id),
    }),
  );

  return {
    mode: "demo",
    activeUserId: profiles[0]?.id ?? null,
    profiles,
    onboardingDraft: profiles[0] ? profileToDraft(profiles[0]) : null,
    mealLogs,
    hydrationLogs,
    workoutSessions,
    progressEntries,
    weeklyReviews,
    reminders: buildReminderPreview(profiles[0].reminders),
  };
}

export const featuredFoodIds = foodItems.slice(0, 10).map((item) => item.id);
