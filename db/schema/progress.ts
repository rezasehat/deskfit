import {
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { appUsers } from "@/db/schema/users";
import { createdAt, updatedAt } from "@/db/schema/common";

export const progressEntries = pgTable("progress_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  entryDate: date("entry_date").notNull(),
  weightKg: numeric("weight_kg", { precision: 6, scale: 2 }),
  waistCm: numeric("waist_cm", { precision: 6, scale: 2 }),
  steps: integer("steps").notNull().default(0),
  energy: integer("energy").notNull().default(3),
  sleepQuality: integer("sleep_quality").notNull().default(3),
  painLevel: integer("pain_level").notNull().default(2),
  sedentaryBreaksCompleted: integer("sedentary_breaks_completed").notNull().default(0),
  waterMl: integer("water_ml").notNull().default(0),
  workoutsCompleted: integer("workouts_completed").notNull().default(0),
  motivation: integer("motivation").notNull().default(3),
  nonScaleWin: text("non_scale_win"),
  mood: text("mood"),
  note: text("note"),
  metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
  ...{ createdAt, updatedAt },
});

export const weeklyReviews = pgTable("weekly_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  adherenceScore: integer("adherence_score").notNull(),
  progressScore: integer("progress_score").notNull(),
  recoveryScore: integer("recovery_score").notNull(),
  weightChange: numeric("weight_change", { precision: 6, scale: 2 }).notNull(),
  waistChange: numeric("waist_change", { precision: 6, scale: 2 }).notNull(),
  recommendationType: text("recommendation_type").notNull(),
  explanation: text("explanation").notNull(),
  nextWeekAdjustment: text("next_week_adjustment").notNull(),
  recommendationList: jsonb("recommendation_list").$type<string[]>().notNull().default([]),
  changeReasons: jsonb("change_reasons").$type<string[]>().notNull().default([]),
  signalSummary: jsonb("signal_summary").$type<string[]>().notNull().default([]),
  nextWeekStatus: text("next_week_status").notNull().default("hold"),
  nextWeekFocus: text("next_week_focus").notNull(),
  ...{ createdAt, updatedAt },
});

export const coachRecommendations = pgTable("coach_recommendations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  status: text("status").notNull().default("active"),
  summary: text("summary").notNull(),
  explanation: text("explanation").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  effectiveWeek: integer("effective_week").notNull().default(1),
  ...{ createdAt, updatedAt },
});
