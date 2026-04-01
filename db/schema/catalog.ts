import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  numeric,
} from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "@/db/schema/common";

export const foodItemsTable = pgTable("food_items", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  portion: text("portion").notNull(),
  kcal: integer("kcal").notNull(),
  protein: numeric("protein", { precision: 6, scale: 2 }).notNull(),
  fiber: numeric("fiber", { precision: 6, scale: 2 }).notNull(),
  category: text("category").notNull(),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  swapSuggestions: jsonb("swap_suggestions").$type<string[]>().notNull().default([]),
  ...{ createdAt, updatedAt },
});

export const exerciseLibraryTable = pgTable("exercise_library", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  location: text("location").notNull(),
  beginnerLevel: text("beginner_level").notNull(),
  obesitySafe: boolean("obesity_safe").notNull().default(true),
  kneeFriendly: boolean("knee_friendly").notNull().default(true),
  backFriendly: boolean("back_friendly").notNull().default(true),
  duration: text("duration").notNull(),
  sets: text("sets").notNull(),
  reps: text("reps").notNull(),
  instructions: jsonb("instructions").$type<string[]>().notNull().default([]),
  regressionOption: text("regression_option").notNull(),
  progressionOption: text("progression_option").notNull(),
  ...{ createdAt, updatedAt },
});
