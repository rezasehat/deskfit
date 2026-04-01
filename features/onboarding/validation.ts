import { z } from "zod";

const healthFlagsSchema = z.object({
  kneePain: z.boolean(),
  backPain: z.boolean(),
  hypertension: z.boolean(),
  diabetes: z.boolean(),
  heartHistory: z.boolean(),
  shortnessOfBreath: z.boolean(),
  chestPain: z.boolean(),
  dizzinessOrFainting: z.boolean(),
  doctorRestriction: z.boolean(),
  pregnancy: z.boolean(),
});

const readinessSchema = z.object({
  walkMinutes: z.union([
    z.literal(5),
    z.literal(10),
    z.literal(20),
    z.literal(30),
  ]),
  chairStandWithoutHands: z.boolean(),
  wallPushUp: z.boolean(),
  exerciseExperience: z.enum(["never", "sometimes", "routine"]),
  mobilityDifficulty: z.boolean(),
});

const eatingPatternSchema = z.object({
  mealsPerDay: z.number().int().min(1).max(6),
  contexts: z.array(z.string()).min(1, "Pilih minimal satu konteks makan."),
  challenges: z.array(z.string()),
  dietaryStyle: z.enum(["bebas", "high-protein", "low-sugar", "vegetarian"]),
  waterIntakeLiters: z.number().min(0.5).max(6),
});

const remindersSchema = z.object({
  standUpReminder: z.boolean(),
  drinkWaterReminder: z.boolean(),
  mealReminder: z.boolean(),
  workoutReminder: z.boolean(),
  sleepReminder: z.boolean(),
  weeklyCheckInReminder: z.boolean(),
  preferredBlocks: z.array(
    z.enum([
      "06:00-09:00",
      "09:00-12:00",
      "12:00-15:00",
      "15:00-18:00",
      "18:00-21:00",
    ]),
  ),
});

export const onboardingDraftSchema = z.object({
  name: z.string().min(2),
  age: z.number().int().min(15).max(90),
  sex: z.enum(["pria", "wanita", "lainnya"]),
  heightCm: z.number().int().min(120).max(230),
  weightKg: z.number().min(35).max(260),
  waistCm: z.number().min(45).max(220).optional(),
  goal: z.enum([
    "turun-berat-badan",
    "kurangi-lemak",
    "tingkatkan-stamina",
    "mulai-aktif",
    "siap-mulai-gym",
    "jaga-berat-badan",
  ]),
  sittingHours: z.number().int().min(4).max(16),
  workType: z.enum(["kantoran", "remote", "hybrid", "freelance", "shift"]),
  wakeTime: z.string().min(4),
  sleepTime: z.string().min(4),
  stressLevel: z.number().int().min(1).max(5),
  stepsAverage: z.number().int().min(0).max(50000).optional(),
  healthFlags: healthFlagsSchema,
  readiness: readinessSchema,
  equipment: z.array(
    z.enum([
      "no-equipment",
      "home-workout",
      "resistance-bands",
      "dumbbells",
      "gym-access",
      "treadmill-bike",
    ]),
  ),
  eatingPattern: eatingPatternSchema,
  fastingPreference: z.enum(["none", "12:12", "14:10", "16:8"]),
  reminders: remindersSchema,
  disclaimerAccepted: z.boolean(),
});

export const onboardingDraftUpdateSchema = onboardingDraftSchema.partial();
