import {
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { appUsers } from "@/db/schema/users";
import { createdAt, updatedAt } from "@/db/schema/common";

export const mealLogs = pgTable("meal_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  mealDate: date("meal_date").notNull(),
  mealType: text("meal_type").notNull(),
  foodItemIds: jsonb("food_item_ids").$type<string[]>().notNull().default([]),
  mealPhotoAssetId: uuid("meal_photo_asset_id"),
  note: text("note"),
  totalKcal: integer("total_kcal").notNull(),
  totalProtein: numeric("total_protein", { precision: 6, scale: 2 }).notNull(),
  totalFiber: numeric("total_fiber", { precision: 6, scale: 2 }).notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
  ...{ createdAt, updatedAt },
});

export const hydrationLogs = pgTable("hydration_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => appUsers.id, { onDelete: "cascade" }),
  logDate: date("log_date").notNull(),
  amountMl: integer("amount_ml").notNull(),
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
  ...{ createdAt, updatedAt },
});
