import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  time,
  uuid,
  numeric,
} from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "@/db/schema/common";

export const appUsers = pgTable("app_users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
  fullName: text("full_name"),
  avatarUrl: text("avatar_url"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  ...{ createdAt, updatedAt },
});

export const onboardingProfiles = pgTable("onboarding_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  age: integer("age").notNull(),
  sex: text("sex").notNull(),
  heightCm: integer("height_cm").notNull(),
  weightKg: numeric("weight_kg", { precision: 6, scale: 2 }).notNull(),
  waistCm: numeric("waist_cm", { precision: 6, scale: 2 }),
  sittingHours: integer("sitting_hours").notNull(),
  workType: text("work_type").notNull(),
  wakeTime: time("wake_time").notNull(),
  sleepTime: time("sleep_time").notNull(),
  preferredReminderBlocks: jsonb("preferred_reminder_blocks")
    .$type<string[]>()
    .notNull()
    .default([]),
  stressLevel: integer("stress_level").notNull().default(3),
  averageSteps: integer("average_steps"),
  equipmentAccess: jsonb("equipment_access").$type<string[]>().notNull().default([]),
  eatingContexts: jsonb("eating_contexts").$type<string[]>().notNull().default([]),
  eatingChallenges: jsonb("eating_challenges").$type<string[]>().notNull().default([]),
  dietaryStyle: text("dietary_style").notNull().default("bebas"),
  mealsPerDay: integer("meals_per_day").notNull().default(3),
  waterIntakeLiters: numeric("water_intake_liters", { precision: 4, scale: 1 })
    .notNull()
    .default("1.8"),
  exerciseExperience: text("exercise_experience").notNull().default("never"),
  walkMinutes: integer("walk_minutes").notNull().default(10),
  chairStandWithoutHands: boolean("chair_stand_without_hands").notNull().default(false),
  wallPushUp: boolean("wall_push_up").notNull().default(false),
  mobilityDifficulty: boolean("mobility_difficulty").notNull().default(false),
  disclaimerAccepted: boolean("disclaimer_accepted").notNull().default(true),
  ...{ createdAt, updatedAt },
});

export const healthFlags = pgTable("health_flags", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  kneePain: boolean("knee_pain").notNull().default(false),
  backPain: boolean("back_pain").notNull().default(false),
  hypertension: boolean("hypertension").notNull().default(false),
  diabetes: boolean("diabetes").notNull().default(false),
  heartHistory: boolean("heart_history").notNull().default(false),
  shortnessOfBreath: boolean("shortness_of_breath").notNull().default(false),
  chestPain: boolean("chest_pain").notNull().default(false),
  dizzinessOrFainting: boolean("dizziness_or_fainting").notNull().default(false),
  doctorRestriction: boolean("doctor_restriction").notNull().default(false),
  pregnancy: boolean("pregnancy").notNull().default(false),
  ...{ createdAt, updatedAt },
});

export const userGoals = pgTable("user_goals", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  goalType: text("goal_type").notNull(),
  trackName: text("track_name").notNull(),
  readinessScore: integer("readiness_score").notNull(),
  riskScore: integer("risk_score").notNull(),
  startingWeek: integer("starting_week").notNull().default(1),
  workoutPath: text("workout_path").notNull(),
  fastingStatus: text("fasting_status").notNull(),
  safetyNotes: jsonb("safety_notes").$type<string[]>().notNull().default([]),
  nextActions: jsonb("next_actions").$type<string[]>().notNull().default([]),
  calorieTargetMin: integer("calorie_target_min").notNull(),
  calorieTargetMax: integer("calorie_target_max").notNull(),
  proteinTargetMin: integer("protein_target_min").notNull(),
  proteinTargetMax: integer("protein_target_max").notNull(),
  waterTargetMl: integer("water_target_ml").notNull(),
  breakCadenceMinutes: integer("break_cadence_minutes").notNull(),
  mealFocus: jsonb("meal_focus").$type<string[]>().notNull().default([]),
  ...{ createdAt, updatedAt },
});

export const reminderSettings = pgTable("reminder_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  standUpReminder: boolean("stand_up_reminder").notNull().default(true),
  drinkWaterReminder: boolean("drink_water_reminder").notNull().default(true),
  mealReminder: boolean("meal_reminder").notNull().default(true),
  workoutReminder: boolean("workout_reminder").notNull().default(true),
  sleepReminder: boolean("sleep_reminder").notNull().default(false),
  weeklyCheckInReminder: boolean("weekly_check_in_reminder").notNull().default(true),
  preferredBlocks: jsonb("preferred_blocks").$type<string[]>().notNull().default([]),
  ...{ createdAt, updatedAt },
});

export const fastingSettings = pgTable("fasting_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  protocol: text("protocol").notNull().default("none"),
  status: text("status").notNull().default("optional"),
  windowStart: time("window_start"),
  windowEnd: time("window_end"),
  cautionText: text("caution_text"),
  ...{ createdAt, updatedAt },
});

export const notificationPreferences = pgTable("notification_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  pushEnabled: boolean("push_enabled").notNull().default(true),
  emailEnabled: boolean("email_enabled").notNull().default(true),
  quietHoursStart: time("quiet_hours_start"),
  quietHoursEnd: time("quiet_hours_end"),
  ...{ createdAt, updatedAt },
});
