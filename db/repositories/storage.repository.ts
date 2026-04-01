import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  storageConnections,
  storageFolderMap,
} from "@/db/schema";
import {
  readMockStorageState,
  updateMockStorageState,
} from "@/data/mock/storage";
import type { StorageConnectionWithSecrets } from "@/lib/storage/types";
import { isLiveMode } from "@/lib/runtime";
import type {
  StorageConnection,
  StorageFolderMap,
  StorageFolderPurpose,
} from "@/types";

function ensureDb() {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_URL is required for storage metadata operations.");
  }

  return db;
}

function toIsoString(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapConnectionRow(
  row: typeof storageConnections.$inferSelect,
): StorageConnectionWithSecrets {
  return {
    id: row.id,
    provider: row.provider,
    mode: row.mode,
    ownerAppUserId: row.ownerAppUserId,
    googleAccountEmail: row.googleAccountEmail,
    scope: row.scope,
    rootFolderId: row.rootFolderId ?? null,
    status: row.status,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
    lastCheckedAt: row.lastCheckedAt ? toIsoString(row.lastCheckedAt) : null,
    lastError: row.lastError ?? null,
    encryptedRefreshToken: row.encryptedRefreshToken,
    encryptedAccessToken: row.encryptedAccessToken ?? null,
    accessTokenExpiresAt: row.accessTokenExpiresAt ?? null,
  };
}

function mapFolderMapRow(row: typeof storageFolderMap.$inferSelect): StorageFolderMap {
  return {
    id: row.id,
    appUserId: row.appUserId,
    purpose: row.purpose,
    driveFolderId: row.driveFolderId,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

function getMockConnectionWithSecrets() {
  const state = readMockStorageState();
  if (!state.connection) return null;

  return {
    ...state.connection,
    status: "active",
    encryptedRefreshToken: "mock-refresh-token",
    encryptedAccessToken: null,
    accessTokenExpiresAt: null,
  } satisfies StorageConnectionWithSecrets;
}

export async function getActiveConnection() {
  if (!isLiveMode()) {
    return getMockConnectionWithSecrets();
  }

  const db = ensureDb();
  const row = await db.query.storageConnections.findFirst({
    where: eq(storageConnections.status, "active"),
    orderBy: [desc(storageConnections.updatedAt)],
  });

  return row ? mapConnectionRow(row) : null;
}

export async function getLatestConnection() {
  if (!isLiveMode()) {
    return getMockConnectionWithSecrets();
  }

  const db = ensureDb();
  const row = await db.query.storageConnections.findFirst({
    orderBy: [desc(storageConnections.updatedAt)],
  });

  return row ? mapConnectionRow(row) : null;
}

export async function getConnectionById(connectionId: string) {
  if (!isLiveMode()) {
    const connection = getMockConnectionWithSecrets();
    return connection?.id === connectionId ? connection : null;
  }

  const db = ensureDb();
  const row = await db.query.storageConnections.findFirst({
    where: eq(storageConnections.id, connectionId),
  });

  return row ? mapConnectionRow(row) : null;
}

export async function upsertConnection(input: {
  ownerAppUserId: string;
  provider: StorageConnection["provider"];
  mode: StorageConnection["mode"];
  googleAccountEmail: string;
  encryptedRefreshToken: string;
  encryptedAccessToken?: string | null;
  accessTokenExpiresAt?: Date | null;
  scope: string;
  rootFolderId?: string | null;
  status?: StorageConnection["status"];
  lastCheckedAt?: Date | null;
  lastError?: string | null;
}): Promise<StorageConnectionWithSecrets | null> {
  if (!isLiveMode()) {
    const nextConnection = {
      id: readMockStorageState().connection?.id ?? crypto.randomUUID(),
      provider: "mock",
      mode: "owner_drive",
      ownerAppUserId: input.ownerAppUserId,
      googleAccountEmail: input.googleAccountEmail,
      scope: input.scope,
      rootFolderId: input.rootFolderId ?? "mock-root-folder",
      status: "active",
      createdAt: readMockStorageState().connection?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastCheckedAt: new Date().toISOString(),
      lastError: input.lastError ?? null,
      encryptedRefreshToken: input.encryptedRefreshToken,
      encryptedAccessToken: input.encryptedAccessToken ?? null,
      accessTokenExpiresAt: input.accessTokenExpiresAt ?? null,
    } satisfies StorageConnectionWithSecrets;

    updateMockStorageState((current) => ({
      ...current,
      connection: {
        id: nextConnection.id,
        provider: nextConnection.provider,
        mode: nextConnection.mode,
        ownerAppUserId: nextConnection.ownerAppUserId,
        googleAccountEmail: nextConnection.googleAccountEmail,
        scope: nextConnection.scope,
        rootFolderId: nextConnection.rootFolderId,
        status: nextConnection.status,
        createdAt: nextConnection.createdAt,
        updatedAt: nextConnection.updatedAt,
        lastCheckedAt: nextConnection.lastCheckedAt,
        lastError: nextConnection.lastError,
      },
    }));

    return nextConnection;
  }

  const db = ensureDb();
  const existing = await db.query.storageConnections.findFirst({
    orderBy: [desc(storageConnections.updatedAt)],
  });

  if (existing) {
    const [row] = await db
      .update(storageConnections)
      .set({
        ownerAppUserId: input.ownerAppUserId,
        googleAccountEmail: input.googleAccountEmail,
        encryptedRefreshToken: input.encryptedRefreshToken,
        encryptedAccessToken: input.encryptedAccessToken ?? null,
        accessTokenExpiresAt: input.accessTokenExpiresAt ?? null,
        scope: input.scope,
        rootFolderId: input.rootFolderId ?? null,
        status: input.status ?? "active",
        updatedAt: new Date(),
        lastCheckedAt: input.lastCheckedAt ?? new Date(),
        lastError: input.lastError ?? null,
      })
      .where(eq(storageConnections.id, existing.id))
      .returning();

    return mapConnectionRow(row);
  }

  const [row] = await db
    .insert(storageConnections)
    .values({
      provider: input.provider,
      mode: input.mode,
      ownerAppUserId: input.ownerAppUserId,
      googleAccountEmail: input.googleAccountEmail,
      encryptedRefreshToken: input.encryptedRefreshToken,
      encryptedAccessToken: input.encryptedAccessToken ?? null,
      accessTokenExpiresAt: input.accessTokenExpiresAt ?? null,
      scope: input.scope,
      rootFolderId: input.rootFolderId ?? null,
      status: input.status ?? "active",
      lastCheckedAt: input.lastCheckedAt ?? new Date(),
      lastError: input.lastError ?? null,
    })
    .returning();

  return mapConnectionRow(row);
}

export async function updateConnectionRecord(
  connectionId: string,
  patch: Partial<{
    rootFolderId: string | null;
    status: StorageConnection["status"];
    lastCheckedAt: Date | null;
    lastError: string | null;
    encryptedAccessToken: string | null;
    accessTokenExpiresAt: Date | null;
    encryptedRefreshToken: string;
  }>,
) {
  if (!isLiveMode()) {
    return updateMockStorageState((current) => ({
      ...current,
      connection: current.connection
        ? {
            ...current.connection,
            rootFolderId:
              patch.rootFolderId !== undefined
                ? patch.rootFolderId
                : current.connection.rootFolderId,
            status: patch.status ?? current.connection.status,
            updatedAt: new Date().toISOString(),
            lastCheckedAt:
              patch.lastCheckedAt !== undefined
                ? patch.lastCheckedAt?.toISOString?.() ?? null
                : current.connection.lastCheckedAt,
            lastError:
              patch.lastError !== undefined
                ? patch.lastError
                : current.connection.lastError,
          }
        : null,
    })).connection;
  }

  const db = ensureDb();
  const [row] = await db
    .update(storageConnections)
    .set({
      ...(patch.rootFolderId !== undefined ? { rootFolderId: patch.rootFolderId } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.lastCheckedAt !== undefined ? { lastCheckedAt: patch.lastCheckedAt } : {}),
      ...(patch.lastError !== undefined ? { lastError: patch.lastError } : {}),
      ...(patch.encryptedAccessToken !== undefined
        ? { encryptedAccessToken: patch.encryptedAccessToken }
        : {}),
      ...(patch.accessTokenExpiresAt !== undefined
        ? { accessTokenExpiresAt: patch.accessTokenExpiresAt }
        : {}),
      ...(patch.encryptedRefreshToken !== undefined
        ? { encryptedRefreshToken: patch.encryptedRefreshToken }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(storageConnections.id, connectionId))
    .returning();

  return row ? mapConnectionRow(row) : null;
}

export async function markConnectionError(
  connectionId: string,
  lastError: string,
  status: StorageConnection["status"] = "error",
) {
  return updateConnectionRecord(connectionId, {
    status,
    lastCheckedAt: new Date(),
    lastError,
  });
}

export async function markConnectionDisconnected(connectionId: string) {
  return updateConnectionRecord(connectionId, {
    status: "disconnected",
    encryptedAccessToken: null,
    accessTokenExpiresAt: null,
    lastCheckedAt: new Date(),
    lastError: null,
  });
}

export async function updateRootFolderId(connectionId: string, rootFolderId: string | null) {
  return updateConnectionRecord(connectionId, {
    rootFolderId,
  });
}

export async function updateConnectionTokenCache(input: {
  connectionId: string;
  encryptedAccessToken?: string | null;
  accessTokenExpiresAt?: Date | null;
}) {
  return updateConnectionRecord(input.connectionId, {
    encryptedAccessToken: input.encryptedAccessToken ?? null,
    accessTokenExpiresAt: input.accessTokenExpiresAt ?? null,
  });
}

export async function touchConnectionHealth(input: {
  connectionId: string;
  status?: StorageConnection["status"];
  rootFolderId?: string | null;
  lastError?: string | null;
}) {
  return updateConnectionRecord(input.connectionId, {
    status: input.status,
    rootFolderId: input.rootFolderId,
    lastCheckedAt: new Date(),
    lastError: input.lastError ?? null,
  });
}

export async function listFolderMapForUser(appUserId: string) {
  if (!isLiveMode()) {
    return readMockStorageState().folderMap.filter((item) => item.appUserId === appUserId);
  }

  const db = ensureDb();
  const rows = await db.query.storageFolderMap.findMany({
    where: eq(storageFolderMap.appUserId, appUserId),
  });

  return rows.map(mapFolderMapRow);
}

export async function listFolderMaps(limit = 24) {
  if (!isLiveMode()) {
    return readMockStorageState().folderMap.slice(0, limit);
  }

  const db = ensureDb();
  const rows = await db.query.storageFolderMap.findMany({
    orderBy: [desc(storageFolderMap.updatedAt)],
    limit,
  });

  return rows.map(mapFolderMapRow);
}

export async function upsertFolderMap(input: {
  appUserId: string;
  purpose: StorageFolderPurpose;
  driveFolderId: string;
}) {
  if (!isLiveMode()) {
    return updateMockStorageState((current) => {
      const existing = current.folderMap.find(
        (item) => item.appUserId === input.appUserId && item.purpose === input.purpose,
      );

      if (existing) {
        return {
          ...current,
          folderMap: current.folderMap.map((item) =>
            item.id === existing.id
              ? {
                  ...item,
                  driveFolderId: input.driveFolderId,
                  updatedAt: new Date().toISOString(),
                }
              : item,
          ),
        };
      }

      return {
        ...current,
        folderMap: [
          ...current.folderMap,
          {
            id: crypto.randomUUID(),
            appUserId: input.appUserId,
            purpose: input.purpose,
            driveFolderId: input.driveFolderId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
      };
    }).folderMap.find(
      (item) => item.appUserId === input.appUserId && item.purpose === input.purpose,
    )!;
  }

  const db = ensureDb();
  const existing = await db.query.storageFolderMap.findFirst({
    where: and(
      eq(storageFolderMap.appUserId, input.appUserId),
      eq(storageFolderMap.purpose, input.purpose),
    ),
  });

  if (existing) {
    const [row] = await db
      .update(storageFolderMap)
      .set({
        driveFolderId: input.driveFolderId,
        updatedAt: new Date(),
      })
      .where(eq(storageFolderMap.id, existing.id))
      .returning();

    return mapFolderMapRow(row);
  }

  const [row] = await db
    .insert(storageFolderMap)
    .values({
      appUserId: input.appUserId,
      purpose: input.purpose,
      driveFolderId: input.driveFolderId,
    })
    .returning();

  return mapFolderMapRow(row);
}

export async function getConnectionsForOwners(ownerAppUserIds: string[]) {
  if (!isLiveMode()) {
    const connection = getMockConnectionWithSecrets();
    return connection && ownerAppUserIds.includes(connection.ownerAppUserId)
      ? [connection]
      : [];
  }

  const db = ensureDb();
  const rows = await db.query.storageConnections.findMany({
    where: inArray(storageConnections.ownerAppUserId, ownerAppUserIds),
    orderBy: [desc(storageConnections.updatedAt)],
  });

  return rows.map(mapConnectionRow);
}
