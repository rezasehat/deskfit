CREATE TABLE "exercise_library" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"location" text NOT NULL,
	"beginner_level" text NOT NULL,
	"obesity_safe" boolean DEFAULT true NOT NULL,
	"knee_friendly" boolean DEFAULT true NOT NULL,
	"back_friendly" boolean DEFAULT true NOT NULL,
	"duration" text NOT NULL,
	"sets" text NOT NULL,
	"reps" text NOT NULL,
	"instructions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"regression_option" text NOT NULL,
	"progression_option" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "food_items" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"portion" text NOT NULL,
	"kcal" integer NOT NULL,
	"protein" numeric(6, 2) NOT NULL,
	"fiber" numeric(6, 2) NOT NULL,
	"category" text NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"swap_suggestions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"full_name" text,
	"avatar_url" text,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fasting_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"protocol" text DEFAULT 'none' NOT NULL,
	"status" text DEFAULT 'optional' NOT NULL,
	"window_start" time,
	"window_end" time,
	"caution_text" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "health_flags" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"knee_pain" boolean DEFAULT false NOT NULL,
	"back_pain" boolean DEFAULT false NOT NULL,
	"hypertension" boolean DEFAULT false NOT NULL,
	"diabetes" boolean DEFAULT false NOT NULL,
	"heart_history" boolean DEFAULT false NOT NULL,
	"shortness_of_breath" boolean DEFAULT false NOT NULL,
	"chest_pain" boolean DEFAULT false NOT NULL,
	"dizziness_or_fainting" boolean DEFAULT false NOT NULL,
	"doctor_restriction" boolean DEFAULT false NOT NULL,
	"pregnancy" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"push_enabled" boolean DEFAULT true NOT NULL,
	"email_enabled" boolean DEFAULT true NOT NULL,
	"quiet_hours_start" time,
	"quiet_hours_end" time,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "onboarding_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"age" integer NOT NULL,
	"sex" text NOT NULL,
	"height_cm" integer NOT NULL,
	"weight_kg" numeric(6, 2) NOT NULL,
	"waist_cm" numeric(6, 2),
	"sitting_hours" integer NOT NULL,
	"work_type" text NOT NULL,
	"wake_time" time NOT NULL,
	"sleep_time" time NOT NULL,
	"preferred_reminder_blocks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"stress_level" integer DEFAULT 3 NOT NULL,
	"average_steps" integer,
	"equipment_access" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"eating_contexts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"eating_challenges" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"dietary_style" text DEFAULT 'bebas' NOT NULL,
	"meals_per_day" integer DEFAULT 3 NOT NULL,
	"water_intake_liters" numeric(4, 1) DEFAULT '1.8' NOT NULL,
	"exercise_experience" text DEFAULT 'never' NOT NULL,
	"walk_minutes" integer DEFAULT 10 NOT NULL,
	"chair_stand_without_hands" boolean DEFAULT false NOT NULL,
	"wall_push_up" boolean DEFAULT false NOT NULL,
	"mobility_difficulty" boolean DEFAULT false NOT NULL,
	"disclaimer_accepted" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminder_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"stand_up_reminder" boolean DEFAULT true NOT NULL,
	"drink_water_reminder" boolean DEFAULT true NOT NULL,
	"meal_reminder" boolean DEFAULT true NOT NULL,
	"workout_reminder" boolean DEFAULT true NOT NULL,
	"sleep_reminder" boolean DEFAULT false NOT NULL,
	"weekly_check_in_reminder" boolean DEFAULT true NOT NULL,
	"preferred_blocks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_goals" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"goal_type" text NOT NULL,
	"track_name" text NOT NULL,
	"readiness_score" integer NOT NULL,
	"risk_score" integer NOT NULL,
	"starting_week" integer DEFAULT 1 NOT NULL,
	"workout_path" text NOT NULL,
	"fasting_status" text NOT NULL,
	"safety_notes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"next_actions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"calorie_target_min" integer NOT NULL,
	"calorie_target_max" integer NOT NULL,
	"protein_target_min" integer NOT NULL,
	"protein_target_max" integer NOT NULL,
	"water_target_ml" integer NOT NULL,
	"break_cadence_minutes" integer NOT NULL,
	"meal_focus" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hydration_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"log_date" date NOT NULL,
	"amount_ml" integer NOT NULL,
	"logged_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meal_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"meal_date" date NOT NULL,
	"meal_type" text NOT NULL,
	"food_item_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text,
	"total_kcal" integer NOT NULL,
	"total_protein" numeric(6, 2) NOT NULL,
	"total_fiber" numeric(6, 2) NOT NULL,
	"logged_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_checkins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"checkin_date" date NOT NULL,
	"energy" integer NOT NULL,
	"pain" integer NOT NULL,
	"sleep_quality" integer NOT NULL,
	"motivation" integer NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sedentary_break_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"log_date" date NOT NULL,
	"duration_min" integer DEFAULT 3 NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"logged_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"week_number" integer NOT NULL,
	"day_number" integer NOT NULL,
	"title" text NOT NULL,
	"phase" text NOT NULL,
	"focus" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"target_duration_min" integer NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"caution" text,
	"is_recommended_today" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workout_day_id" uuid NOT NULL,
	"exercise_id" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"sets" text NOT NULL,
	"reps" text NOT NULL,
	"duration" text NOT NULL,
	"instructions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"regression_option" text NOT NULL,
	"progression_option" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"track_name" text NOT NULL,
	"workout_path" text NOT NULL,
	"current_week" integer DEFAULT 1 NOT NULL,
	"current_phase" text NOT NULL,
	"readiness_score" integer NOT NULL,
	"risk_score" integer NOT NULL,
	"program_status" text DEFAULT 'active' NOT NULL,
	"safety_notes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"next_actions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"latest_adjustment" text DEFAULT 'build' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workout_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"workout_day_id" uuid,
	"session_date" date NOT NULL,
	"workout_track" text NOT NULL,
	"workout_title" text NOT NULL,
	"duration_min" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"effort" integer DEFAULT 5 NOT NULL,
	"pain_after" text DEFAULT 'same' NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"exercise_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coach_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"summary" text NOT NULL,
	"explanation" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"effective_week" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progress_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"entry_date" date NOT NULL,
	"weight_kg" numeric(6, 2),
	"waist_cm" numeric(6, 2),
	"steps" integer DEFAULT 0 NOT NULL,
	"energy" integer DEFAULT 3 NOT NULL,
	"sleep_quality" integer DEFAULT 3 NOT NULL,
	"pain_level" integer DEFAULT 2 NOT NULL,
	"sedentary_breaks_completed" integer DEFAULT 0 NOT NULL,
	"water_ml" integer DEFAULT 0 NOT NULL,
	"workouts_completed" integer DEFAULT 0 NOT NULL,
	"motivation" integer DEFAULT 3 NOT NULL,
	"non_scale_win" text,
	"mood" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weekly_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"adherence_score" integer NOT NULL,
	"progress_score" integer NOT NULL,
	"recovery_score" integer NOT NULL,
	"weight_change" numeric(6, 2) NOT NULL,
	"waist_change" numeric(6, 2) NOT NULL,
	"recommendation_type" text NOT NULL,
	"explanation" text NOT NULL,
	"next_week_adjustment" text NOT NULL,
	"recommendation_list" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"change_reasons" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"signal_summary" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"next_week_status" text DEFAULT 'hold' NOT NULL,
	"next_week_focus" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fasting_settings" ADD CONSTRAINT "fasting_settings_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "health_flags" ADD CONSTRAINT "health_flags_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ADD CONSTRAINT "onboarding_profiles_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_settings" ADD CONSTRAINT "reminder_settings_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_goals" ADD CONSTRAINT "user_goals_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hydration_logs" ADD CONSTRAINT "hydration_logs_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_logs" ADD CONSTRAINT "meal_logs_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_checkins" ADD CONSTRAINT "daily_checkins_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sedentary_break_logs" ADD CONSTRAINT "sedentary_break_logs_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_days" ADD CONSTRAINT "workout_days_program_id_workout_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."workout_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_workout_day_id_workout_days_id_fk" FOREIGN KEY ("workout_day_id") REFERENCES "public"."workout_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_exercise_id_exercise_library_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise_library"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_programs" ADD CONSTRAINT "workout_programs_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_workout_day_id_workout_days_id_fk" FOREIGN KEY ("workout_day_id") REFERENCES "public"."workout_days"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_recommendations" ADD CONSTRAINT "coach_recommendations_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_entries" ADD CONSTRAINT "progress_entries_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_reviews" ADD CONSTRAINT "weekly_reviews_user_id_app_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_users"("id") ON DELETE cascade ON UPDATE no action;