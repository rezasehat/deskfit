import "server-only";

import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  mediaAccessLogs,
  mediaAssets,
} from "@/db/schema";
import {
  readMockStorageState,
  updateMockStorageState,
} from "@/data/mock/storage";
import { isLiveMode } from "@/lib/runtime";
import type {
  MediaAccessAction,
  MediaAccessLog,
  MediaAsset,
} from "@/types";

function ensureDb() {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_URL is required for storage media operations.");
  }

  return db;
}

function toIsoString(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapMediaAssetRow(row: typeof mediaAssets.$inferSelect): MediaAsset {
  return {
    id: row.id,
    appUserId: row.appUserId,
    uploadedByAppUserId: row.uploadedByAppUserId,
    storageProvider: row.storageProvider,
    connectionId: row.connectionId,
    kind: row.kind,
    driveFileId: row.driveFileId,
    driveParentFolderId: row.driveParentFolderId ?? null,
    originalName: row.originalName,
    storedName: row.storedName,
    mimeType: row.mimeType,
    fileExtension: row.fileExtension ?? null,
    sizeBytes: Number(row.sizeBytes),
    checksumSha256: row.checksumSha256 ?? null,
    width: row.width ?? null,
    height: row.height ?? null,
    visibility: row.visibility,
    status: row.status,
    createdAt: toIsoString(row.createdAt),
    deletedAt: row.deletedAt ? toIsoString(row.deletedAt) : null,
    metadata: (row.metadata as Record<string, unknown> | null) ?? null,
  };
}

function mapAccessLogRow(row: typeof mediaAccessLogs.$inferSelect): MediaAccessLog {
  return {
    id: row.id,
    mediaAssetId: row.mediaAssetId,
    appUserId: row.appUserId ?? null,
    action: row.action,
    createdAt: toIsoString(row.createdAt),
  };
}

export async function createMediaAsset(input: Omit<MediaAsset, "id" | "createdAt" | "deletedAt">) {
  if (!isLiveMode()) {
    return updateMockStorageState((current) => {
      const asset: MediaAsset = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        deletedAt: null,
      };

      return {
        ...current,
        mediaAssets: [asset, ...current.mediaAssets],
      };
    }).mediaAssets[0]!;
  }

  const db = ensureDb();
  const [row] = await db
    .insert(mediaAssets)
    .values({
      appUserId: input.appUserId,
      uploadedByAppUserId: input.uploadedByAppUserId,
      storageProvider: input.storageProvider,
      connectionId: input.connectionId,
      kind: input.kind,
      driveFileId: input.driveFileId,
      driveParentFolderId: input.driveParentFolderId ?? null,
      originalName: input.originalName,
      storedName: input.storedName,
      mimeType: input.mimeType,
      fileExtension: input.fileExtension ?? null,
      sizeBytes: input.sizeBytes,
      checksumSha256: input.checksumSha256 ?? null,
      width: input.width ?? null,
      height: input.height ?? null,
      visibility: input.visibility,
      status: input.status,
      metadata: input.metadata ?? null,
    })
    .returning();

  return mapMediaAssetRow(row);
}

export async function getMediaAssetById(assetId: string) {
  if (!isLiveMode()) {
    return readMockStorageState().mediaAssets.find((item) => item.id === assetId) ?? null;
  }

  const db = ensureDb();
  const row = await db.query.mediaAssets.findFirst({
    where: eq(mediaAssets.id, assetId),
  });

  return row ? mapMediaAssetRow(row) : null;
}

export async function listMediaForUser(input: {
  appUserId: string;
  kind?: MediaAsset["kind"];
  limit?: number;
  includeDeleted?: boolean;
}) {
  if (!isLiveMode()) {
    return readMockStorageState().mediaAssets
      .filter((item) => item.appUserId === input.appUserId)
      .filter((item) => (input.kind ? item.kind === input.kind : true))
      .filter((item) => (input.includeDeleted ? true : !item.deletedAt && item.status !== "deleted"))
      .slice(0, input.limit ?? 24);
  }

  const db = ensureDb();
  const conditions = [
    eq(mediaAssets.appUserId, input.appUserId),
    ...(input.kind ? [eq(mediaAssets.kind, input.kind)] : []),
    ...(input.includeDeleted ? [] : [isNull(mediaAssets.deletedAt)]),
  ];
  const rows = await db.query.mediaAssets.findMany({
    where: and(...conditions),
    orderBy: [desc(mediaAssets.createdAt)],
    limit: input.limit ?? 24,
  });

  return rows.map(mapMediaAssetRow);
}

export async function softDeleteMediaAsset(assetId: string) {
  if (!isLiveMode()) {
    return updateMockStorageState((current) => ({
      ...current,
      mediaAssets: current.mediaAssets.map((item) =>
        item.id === assetId
          ? {
              ...item,
              status: "deleted",
              deletedAt: new Date().toISOString(),
            }
          : item,
      ),
    })).mediaAssets.find((item) => item.id === assetId) ?? null;
  }

  const db = ensureDb();
  const [row] = await db
    .update(mediaAssets)
    .set({
      status: "deleted",
      deletedAt: new Date(),
    })
    .where(eq(mediaAssets.id, assetId))
    .returning();

  return row ? mapMediaAssetRow(row) : null;
}

export async function updateMediaAssetStatus(assetId: string, status: MediaAsset["status"]) {
  if (!isLiveMode()) {
    return updateMockStorageState((current) => ({
      ...current,
      mediaAssets: current.mediaAssets.map((item) =>
        item.id === assetId
          ? {
              ...item,
              status,
            }
          : item,
      ),
    })).mediaAssets.find((item) => item.id === assetId) ?? null;
  }

  const db = ensureDb();
  const [row] = await db
    .update(mediaAssets)
    .set({
      status,
    })
    .where(eq(mediaAssets.id, assetId))
    .returning();

  return row ? mapMediaAssetRow(row) : null;
}

export async function logMediaAccess(input: {
  mediaAssetId: string;
  appUserId?: string | null;
  action: MediaAccessAction;
}) {
  if (!isLiveMode()) {
    return updateMockStorageState((current) => ({
      ...current,
      accessLogs: [
        {
          id: crypto.randomUUID(),
          mediaAssetId: input.mediaAssetId,
          appUserId: input.appUserId ?? null,
          action: input.action,
          createdAt: new Date().toISOString(),
        },
        ...current.accessLogs,
      ],
    })).accessLogs[0]!;
  }

  const db = ensureDb();
  const [row] = await db
    .insert(mediaAccessLogs)
    .values({
      mediaAssetId: input.mediaAssetId,
      appUserId: input.appUserId ?? null,
      action: input.action,
    })
    .returning();

  return mapAccessLogRow(row);
}

export async function countMediaAssets() {
  if (!isLiveMode()) {
    return readMockStorageState().mediaAssets.length;
  }

  const db = ensureDb();
  const rows = await db.select({ id: mediaAssets.id }).from(mediaAssets);
  return rows.length;
}

export async function findByDriveFileId(driveFileId: string) {
  if (!isLiveMode()) {
    return readMockStorageState().mediaAssets.find((item) => item.driveFileId === driveFileId) ?? null;
  }

  const db = ensureDb();
  const row = await db.query.mediaAssets.findFirst({
    where: eq(mediaAssets.driveFileId, driveFileId),
  });

  return row ? mapMediaAssetRow(row) : null;
}

export async function listRecentMedia(limit = 5) {
  if (!isLiveMode()) {
    return readMockStorageState().mediaAssets.slice(0, limit);
  }

  const db = ensureDb();
  const rows = await db.query.mediaAssets.findMany({
    orderBy: [desc(mediaAssets.createdAt)],
    limit,
  });

  return rows.map(mapMediaAssetRow);
}
