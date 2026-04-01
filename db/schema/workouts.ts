import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { appUsers } from "@/db/schema/users";
import { exerciseLibraryTable } from "@/db/schema/catalog";
import { createdAt, updatedAt } from "@/db/schema/common";

export const workoutPrograms = pgTable("workout_programs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  trackName: text("track_name").notNull(),
  workoutPath: text("workout_path").notNull(),
  currentWeek: integer("current_week").notNull().default(1),
  currentPhase: text("current_phase").notNull(),
  readinessScore: integer("readiness_score").notNull(),
  riskScore: integer("risk_score").notNull(),
  programStatus: text("program_status").notNull().default("active"),
  safetyNotes: jsonb("safety_notes").$type<string[]>().notNull().default([]),
  nextActions: jsonb("next_actions").$type<string[]>().notNull().default([]),
  latestAdjustment: text("latest_adjustment").notNull().default("build"),
  ...{ createdAt, updatedAt },
});

export const workoutDays = pgTable("workout_days", {
  id: uuid("id").primaryKey().defaultRandom(),
  programId: uuid("program_id")
    .notNull()
    .references(() => workoutPrograms.id, { onDelete: "cascade" }),
  weekNumber: integer("week_number").notNull(),
  dayNumber: integer("day_number").notNull(),
  title: text("title").notNull(),
  phase: text("phase").notNull(),
  focus: jsonb("focus").$type<string[]>().notNull().default([]),
  targetDurationMin: integer("target_duration_min").notNull(),
  status: text("status").notNull().default("planned"),
  caution: text("caution"),
  isRecommendedToday: boolean("is_recommended_today").notNull().default(false),
  ...{ createdAt, updatedAt },
});

export const workoutExercises = pgTable("workout_exercises", {
  id: uuid("id").primaryKey().defaultRandom(),
  workoutDayId: uuid("workout_day_id")
    .notNull()
    .references(() => workoutDays.id, { onDelete: "cascade" }),
  exerciseId: text("exercise_id")
    .notNull()
    .references(() => exerciseLibraryTable.id, { onDelete: "restrict" }),
  sortOrder: integer("sort_order").notNull().default(0),
  sets: text("sets").notNull(),
  reps: text("reps").notNull(),
  duration: text("duration").notNull(),
  instructions: jsonb("instructions").$type<string[]>().notNull().default([]),
  regressionOption: text("regression_option").notNull(),
  progressionOption: text("progression_option").notNull(),
  ...{ createdAt, updatedAt },
});

export const workoutSessions = pgTable("workout_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  workoutDayId: uuid("workout_day_id").references(() => workoutDays.id, {
    onDelete: "set null",
  }),
  sessionDate: date("session_date").notNull(),
  workoutTrack: text("workout_track").notNull(),
  workoutTitle: text("workout_title").notNull(),
  durationMin: integer("duration_min").notNull().default(0),
  status: text("status").notNull().default("completed"),
  effort: integer("effort").notNull().default(5),
  painAfter: text("pain_after").notNull().default("same"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  exerciseIds: jsonb("exercise_ids").$type<string[]>().notNull().default([]),
  ...{ createdAt, updatedAt },
});

export const sedentaryBreakLogs = pgTable("sedentary_break_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  logDate: date("log_date").notNull(),
  durationMin: integer("duration_min").notNull().default(3),
  source: text("source").notNull().default("manual"),
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
  ...{ createdAt, updatedAt },
});

export const dailyCheckins = pgTable("daily_checkins", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  checkinDate: date("checkin_date").notNull(),
  energy: integer("energy").notNull(),
  pain: integer("pain").notNull(),
  sleepQuality: integer("sleep_quality").notNull(),
  motivation: integer("motivation").notNull(),
  notes: text("notes"),
  ...{ createdAt, updatedAt },
});
