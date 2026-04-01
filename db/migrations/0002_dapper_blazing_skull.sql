CREATE TYPE "public"."media_access_action_enum" AS ENUM('stream', 'download', 'delete', 'upload');--> statement-breakpoint
CREATE TYPE "public"."media_kind_enum" AS ENUM('progress_photo', 'meal_photo', 'report_export', 'coach_attachment', 'avatar');--> statement-breakpoint
CREATE TYPE "public"."media_status_enum" AS ENUM('active', 'deleted', 'error');--> statement-breakpoint
CREATE TYPE "public"."media_visibility_enum" AS ENUM('private');--> statement-breakpoint
CREATE TYPE "public"."storage_connection_mode_enum" AS ENUM('owner_drive');--> statement-breakpoint
CREATE TYPE "public"."storage_connection_status_enum" AS ENUM('active', 'disconnected', 'error');--> statement-breakpoint
CREATE TYPE "public"."storage_folder_purpose_enum" AS ENUM('root', 'progress_photos', 'meal_photos', 'exports');--> statement-breakpoint
CREATE TYPE "public"."storage_provider_enum" AS ENUM('google_drive', 'mock');--> statement-breakpoint
ALTER TABLE "media_access_logs" ALTER COLUMN "action" SET DATA TYPE "public"."media_access_action_enum" USING "action"::"public"."media_access_action_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "storage_provider" SET DEFAULT 'google_drive'::"public"."storage_provider_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "storage_provider" SET DATA TYPE "public"."storage_provider_enum" USING "storage_provider"::"public"."storage_provider_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "kind" SET DATA TYPE "public"."media_kind_enum" USING "kind"::"public"."media_kind_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "visibility" SET DEFAULT 'private'::"public"."media_visibility_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "visibility" SET DATA TYPE "public"."media_visibility_enum" USING "visibility"::"public"."media_visibility_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "status" SET DEFAULT 'active'::"public"."media_status_enum";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "status" SET DATA TYPE "public"."media_status_enum" USING "status"::"public"."media_status_enum";--> statement-breakpoint
ALTER TABLE "storage_connections" ALTER COLUMN "provider" SET DEFAULT 'google_drive'::"public"."storage_provider_enum";--> statement-breakpoint
ALTER TABLE "storage_connections" ALTER COLUMN "provider" SET DATA TYPE "public"."storage_provider_enum" USING "provider"::"public"."storage_provider_enum";--> statement-breakpoint
ALTER TABLE "storage_connections" ALTER COLUMN "mode" SET DEFAULT 'owner_drive'::"public"."storage_connection_mode_enum";--> statement-breakpoint
ALTER TABLE "storage_connections" ALTER COLUMN "mode" SET DATA TYPE "public"."storage_connection_mode_enum" USING "mode"::"public"."storage_connection_mode_enum";--> statement-breakpoint
ALTER TABLE "storage_connections" ALTER COLUMN "status" SET DEFAULT 'active'::"public"."storage_connection_status_enum";--> statement-breakpoint
ALTER TABLE "storage_connections" ALTER COLUMN "status" SET DATA TYPE "public"."storage_connection_status_enum" USING "status"::"public"."storage_connection_status_enum";--> statement-breakpoint
ALTER TABLE "storage_folder_map" ALTER COLUMN "purpose" SET DATA TYPE "public"."storage_folder_purpose_enum" USING "purpose"::"public"."storage_folder_purpose_enum";--> statement-breakpoint
ALTER TABLE "meal_logs" ADD COLUMN "meal_photo_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "meal_logs" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
ALTER TABLE "progress_entries" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_drive_file_unique" ON "media_assets" USING btree ("drive_file_id");--> statement-breakpoint
CREATE INDEX "media_assets_user_kind_created_idx" ON "media_assets" USING btree ("app_user_id","kind","created_at");--> statement-breakpoint
CREATE INDEX "media_assets_uploaded_by_idx" ON "media_assets" USING btree ("uploaded_by_app_user_id");--> statement-breakpoint
CREATE INDEX "storage_connections_owner_app_user_idx" ON "storage_connections" USING btree ("owner_app_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "storage_connections_active_owner_drive_idx" ON "storage_connections" USING btree ("provider","mode") WHERE "storage_connections"."mode" = 'owner_drive' and "storage_connections"."status" = 'active';--> statement-breakpoint
ALTER TABLE "media_assets" DROP COLUMN "updated_at";--> statement-breakpoint
ALTER TABLE "storage_folder_map" ADD CONSTRAINT "storage_folder_map_user_purpose_unique" UNIQUE("app_user_id","purpose");