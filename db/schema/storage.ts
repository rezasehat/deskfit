import {
  bigint,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appUsers } from "@/db/schema/users";
import { createdAt, updatedAt } from "@/db/schema/common";

export const storageProviderEnum = pgEnum("storage_provider_enum", [
  "google_drive",
  "mock",
]);

export const storageConnectionModeEnum = pgEnum("storage_connection_mode_enum", [
  "owner_drive",
]);

export const storageConnectionStatusEnum = pgEnum("storage_connection_status_enum", [
  "active",
  "disconnected",
  "error",
]);

export const mediaKindEnum = pgEnum("media_kind_enum", [
  "progress_photo",
  "meal_photo",
  "report_export",
  "coach_attachment",
  "avatar",
]);

export const mediaVisibilityEnum = pgEnum("media_visibility_enum", ["private"]);

export const mediaStatusEnum = pgEnum("media_status_enum", [
  "active",
  "deleted",
  "error",
]);

export const storageFolderPurposeEnum = pgEnum("storage_folder_purpose_enum", [
  "root",
  "progress_photos",
  "meal_photos",
  "exports",
]);

export const mediaAccessActionEnum = pgEnum("media_access_action_enum", [
  "stream",
  "download",
  "delete",
  "upload",
]);

export const storageConnections = pgTable(
  "storage_connections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: storageProviderEnum("provider").notNull().default("google_drive"),
    mode: storageConnectionModeEnum("mode").notNull().default("owner_drive"),
    ownerAppUserId: uuid("owner_app_user_id")
      .notNull()
      .references(() => appUsers.id, { onDelete: "cascade" }),
    googleAccountEmail: text("google_account_email").notNull(),
    encryptedRefreshToken: text("encrypted_refresh_token").notNull(),
    encryptedAccessToken: text("encrypted_access_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    scope: text("scope").notNull(),
    rootFolderId: text("root_folder_id"),
    status: storageConnectionStatusEnum("status").notNull().default("active"),
    ...{ createdAt, updatedAt },
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    lastError: text("last_error"),
  },
  (table) => [
    index("storage_connections_owner_app_user_idx").on(table.ownerAppUserId),
    uniqueIndex("storage_connections_active_owner_drive_idx")
      .on(table.provider, table.mode)
      .where(
        sql`${table.mode} = 'owner_drive' and ${table.status} = 'active'`,
      ),
  ],
);

export const storageFolderMap = pgTable(
  "storage_folder_map",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appUserId: uuid("app_user_id")
      .notNull()
      .references(() => appUsers.id, { onDelete: "cascade" }),
    purpose: storageFolderPurposeEnum("purpose").notNull(),
    driveFolderId: text("drive_folder_id").notNull(),
    ...{ createdAt, updatedAt },
  },
  (table) => [
    unique("storage_folder_map_user_purpose_unique").on(
      table.appUserId,
      table.purpose,
    ),
  ],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appUserId: uuid("app_user_id")
      .notNull()
      .references(() => appUsers.id, { onDelete: "cascade" }),
    uploadedByAppUserId: uuid("uploaded_by_app_user_id")
      .notNull()
      .references(() => appUsers.id, { onDelete: "cascade" }),
    storageProvider: storageProviderEnum("storage_provider")
      .notNull()
      .default("google_drive"),
    connectionId: uuid("connection_id")
      .notNull()
      .references(() => storageConnections.id, { onDelete: "cascade" }),
    kind: mediaKindEnum("kind").notNull(),
    driveFileId: text("drive_file_id").notNull(),
    driveParentFolderId: text("drive_parent_folder_id"),
    originalName: text("original_name").notNull(),
    storedName: text("stored_name").notNull(),
    mimeType: text("mime_type").notNull(),
    fileExtension: text("file_extension"),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    checksumSha256: text("checksum_sha256"),
    width: integer("width"),
    height: integer("height"),
    visibility: mediaVisibilityEnum("visibility").notNull().default("private"),
    status: mediaStatusEnum("status").notNull().default("active"),
    createdAt,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
  },
  (table) => [
    uniqueIndex("media_assets_drive_file_unique").on(table.driveFileId),
    index("media_assets_user_kind_created_idx").on(
      table.appUserId,
      table.kind,
      table.createdAt,
    ),
    index("media_assets_uploaded_by_idx").on(table.uploadedByAppUserId),
  ],
);

export const mediaAccessLogs = pgTable("media_access_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  mediaAssetId: uuid("media_asset_id")
    .notNull()
    .references(() => mediaAssets.id, { onDelete: "cascade" }),
  appUserId: uuid("app_user_id").references(() => appUsers.id, {
    onDelete: "set null",
  }),
  action: mediaAccessActionEnum("action").notNull(),
  createdAt,
});
