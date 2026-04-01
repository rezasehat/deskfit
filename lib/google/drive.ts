import "server-only";

import { Readable } from "node:stream";
import { google } from "googleapis";
import {
  getActiveConnection,
  listFolderMapForUser,
  markConnectionError,
  touchConnectionHealth,
  updateConnectionTokenCache,
  updateRootFolderId,
  upsertFolderMap,
} from "@/db/repositories/storage.repository";
import {
  DRIVE_FOLDER_NAME_BY_PURPOSE,
  DRIVE_USERS_FOLDER_NAME,
  getDeterministicStoredName,
} from "@/lib/storage/folders";
import { encryptSecret } from "@/lib/storage/crypto";
import {
  StorageConnectionError,
  StorageNotFoundError,
  StorageUploadError,
} from "@/lib/storage/errors";
import { refreshAccessTokenFromStoredConnection } from "@/lib/google/oauth";
import { GOOGLE_DRIVE_APP_ROOT_NAME } from "@/lib/runtime";
import type { StorageConnectionWithSecrets } from "@/lib/storage/types";
import type { MediaAssetKind, StorageFolderPurpose } from "@/types";

const DRIVE_FOLDER_MIME = "application/vnd.google-apps.folder";

type DriveClient = ReturnType<typeof google.drive>;

function createDriveClient(auth: Awaited<ReturnType<typeof refreshAccessTokenFromStoredConnection>>["client"]) {
  return google.drive({
    version: "v3",
    auth,
  });
}

async function findFolderByName(input: {
  drive: DriveClient;
  name: string;
  parentId?: string;
}) {
  const conditions = [
    `mimeType='${DRIVE_FOLDER_MIME}'`,
    "trashed=false",
    `name='${input.name.replace(/'/g, "\\'")}'`,
  ];

  if (input.parentId) {
    conditions.push(`'${input.parentId}' in parents`);
  }

  const response = await input.drive.files.list({
    q: conditions.join(" and "),
    fields: "files(id,name,parents)",
    pageSize: 1,
    supportsAllDrives: false,
  });

  return response.data.files?.[0] ?? null;
}

async function createFolder(input: {
  drive: DriveClient;
  name: string;
  parentId?: string;
}) {
  const response = await input.drive.files.create({
    requestBody: {
      name: input.name,
      mimeType: DRIVE_FOLDER_MIME,
      parents: input.parentId ? [input.parentId] : undefined,
    },
    fields: "id,name,parents",
    supportsAllDrives: false,
  });

  if (!response.data.id) {
    throw new StorageConnectionError("Google Drive folder creation did not return an id.");
  }

  return response.data.id;
}

async function ensureFolder(input: {
  drive: DriveClient;
  name: string;
  parentId?: string;
}) {
  const existing = await findFolderByName(input);
  if (existing?.id) {
    return existing.id;
  }

  return createFolder(input);
}

async function getValidFolderId(input: {
  drive: DriveClient;
  cachedId?: string | null;
  name: string;
  parentId?: string;
}) {
  if (input.cachedId) {
    try {
      const response = await input.drive.files.get({
        fileId: input.cachedId,
        fields: "id,name,trashed",
        supportsAllDrives: false,
      });

      if (response.data.id && !response.data.trashed) {
        return response.data.id;
      }
    } catch {}
  }

  return ensureFolder({
    drive: input.drive,
    name: input.name,
    parentId: input.parentId,
  });
}

export async function getActiveDriveConnection() {
  const connection = await getActiveConnection();
  if (!connection || connection.provider === "mock") {
    throw new StorageConnectionError("Google Drive owner connection is not active.");
  }

  return connection;
}

export async function getAuthorizedDriveClient(
  connection: StorageConnectionWithSecrets,
) {
  const refreshed = await refreshAccessTokenFromStoredConnection(connection);
  await updateConnectionTokenCache({
    connectionId: connection.id,
    encryptedAccessToken: refreshed.accessToken
      ? encryptSecret(refreshed.accessToken)
      : null,
    accessTokenExpiresAt: refreshed.expiryDate,
  });

  return createDriveClient(refreshed.client);
}

export async function getOrCreateRootFolder(
  connection: StorageConnectionWithSecrets,
) {
  const drive = await getAuthorizedDriveClient(connection);
  const rootFolderId = await getValidFolderId({
    drive,
    cachedId: connection.rootFolderId ?? null,
    name: GOOGLE_DRIVE_APP_ROOT_NAME,
  });

  if (rootFolderId !== connection.rootFolderId) {
    await updateRootFolderId(connection.id, rootFolderId);
  }

  return rootFolderId;
}

export async function getOrCreateUserFolder(
  appUserId: string,
  purpose: StorageFolderPurpose,
  connection?: StorageConnectionWithSecrets,
) {
  const activeConnection = connection ?? (await getActiveDriveConnection());
  const drive = await getAuthorizedDriveClient(activeConnection);
  const rootFolderId = await getOrCreateRootFolder(activeConnection);
  const usersFolderId = await ensureFolder({
    drive,
    name: DRIVE_USERS_FOLDER_NAME,
    parentId: rootFolderId,
  });
  const userRootFolderId = await ensureFolder({
    drive,
    name: appUserId,
    parentId: usersFolderId,
  });

  if (purpose === "root") {
    await upsertFolderMap({
      appUserId,
      purpose: "root",
      driveFolderId: userRootFolderId,
    });
    return userRootFolderId;
  }

  const existingFolders = await listFolderMapForUser(appUserId);
  const cached = existingFolders.find((item) => item.purpose === purpose)?.driveFolderId;
  const folderId = await getValidFolderId({
    drive,
    cachedId: cached,
    name: DRIVE_FOLDER_NAME_BY_PURPOSE[purpose],
    parentId: userRootFolderId,
  });

  await upsertFolderMap({
    appUserId,
    purpose,
    driveFolderId: folderId,
  });

  return folderId;
}

export async function ensureUserFolders(
  appUserId: string,
  connection?: StorageConnectionWithSecrets,
) {
  const activeConnection = connection ?? (await getActiveDriveConnection());
  const root = await getOrCreateUserFolder(appUserId, "root", activeConnection);
  const progressPhotos = await getOrCreateUserFolder(appUserId, "progress_photos", activeConnection);
  const mealPhotos = await getOrCreateUserFolder(appUserId, "meal_photos", activeConnection);
  const exports = await getOrCreateUserFolder(appUserId, "exports", activeConnection);

  return {
    root,
    progress_photos: progressPhotos,
    meal_photos: mealPhotos,
    exports,
  };
}

export async function uploadFileToDrive(input: {
  connection: StorageConnectionWithSecrets;
  appUserId: string;
  kind: MediaAssetKind;
  mimeType: string;
  extension: string;
  folderId: string;
  buffer: Buffer;
  checksumSha256?: string | null;
}) {
  const drive = await getAuthorizedDriveClient(input.connection);
  const storedName = getDeterministicStoredName({
    kind: input.kind,
    appUserId: input.appUserId,
    timestamp: Date.now(),
    extension: input.extension,
  });
  const uploadType = input.buffer.byteLength > 5 * 1024 * 1024 ? "resumable" : "multipart";

  try {
    const response = await drive.files.create({
      uploadType,
      requestBody: {
        name: storedName,
        parents: [input.folderId],
        appProperties: {
          deskfitKind: input.kind,
          deskfitAppUserId: input.appUserId,
          deskfitChecksum: input.checksumSha256 ?? "",
        },
      },
      media: {
        mimeType: input.mimeType,
        body: Readable.from(input.buffer),
      },
      fields: "id,name,mimeType,size,parents",
      supportsAllDrives: false,
    });

    if (!response.data.id) {
      throw new StorageUploadError("Google Drive upload did not return a file id.");
    }

    return {
      fileId: response.data.id,
      storedName: response.data.name ?? storedName,
      mimeType: response.data.mimeType ?? input.mimeType,
      sizeBytes: response.data.size ? Number(response.data.size) : input.buffer.byteLength,
      parentFolderId: response.data.parents?.[0] ?? input.folderId,
    };
  } catch (error) {
    throw error instanceof StorageUploadError
      ? error
      : new StorageUploadError("Google Drive upload failed.");
  }
}

export async function streamDriveFile(
  connection: StorageConnectionWithSecrets,
  driveFileId: string,
) {
  const drive = await getAuthorizedDriveClient(connection);

  try {
    const [metadata, streamResponse] = await Promise.all([
      drive.files.get({
        fileId: driveFileId,
        fields: "id,name,mimeType,size,trashed",
        supportsAllDrives: false,
      }),
      drive.files.get(
        {
          fileId: driveFileId,
          alt: "media",
          supportsAllDrives: false,
        },
        { responseType: "stream" },
      ),
    ]);

    if (metadata.data.trashed) {
      throw new StorageNotFoundError();
    }

    return {
      stream: streamResponse.data as NodeJS.ReadableStream,
      fileName: metadata.data.name ?? "file",
      mimeType: metadata.data.mimeType ?? "application/octet-stream",
      sizeBytes: metadata.data.size ? Number(metadata.data.size) : undefined,
    };
  } catch (error) {
    throw error instanceof StorageNotFoundError
      ? error
      : new StorageNotFoundError();
  }
}

export async function trashDriveFile(
  connection: StorageConnectionWithSecrets,
  driveFileId: string,
) {
  const drive = await getAuthorizedDriveClient(connection);

  await drive.files.update({
    fileId: driveFileId,
    requestBody: {
      trashed: true,
    },
    supportsAllDrives: false,
  });
}

export async function getDriveFileMetadata(
  connection: StorageConnectionWithSecrets,
  driveFileId: string,
) {
  const drive = await getAuthorizedDriveClient(connection);

  try {
    const response = await drive.files.get({
      fileId: driveFileId,
      fields: "id,name,mimeType,size,parents,trashed",
      supportsAllDrives: false,
    });

    return {
      fileId: response.data.id ?? "",
      name: response.data.name ?? "file",
      mimeType: response.data.mimeType ?? "application/octet-stream",
      sizeBytes: response.data.size ? Number(response.data.size) : undefined,
      parentFolderId: response.data.parents?.[0] ?? null,
      trashed: Boolean(response.data.trashed),
    };
  } catch {
    return null;
  }
}

export async function listRecentDriveFiles(
  connection: StorageConnectionWithSecrets,
  limit = 10,
) {
  const drive = await getAuthorizedDriveClient(connection);
  const response = await drive.files.list({
    q: "trashed=false",
    fields: "files(id,name,mimeType,size,parents,trashed)",
    pageSize: limit,
    orderBy: "createdTime desc",
    supportsAllDrives: false,
  });

  return response.data.files ?? [];
}

export async function verifyStorageConnectionHealth(
  connection?: StorageConnectionWithSecrets,
) {
  const activeConnection = connection ?? (await getActiveDriveConnection());

  try {
    const rootFolderId = await getOrCreateRootFolder(activeConnection);
    await touchConnectionHealth({
      connectionId: activeConnection.id,
      status: "active",
      rootFolderId,
      lastError: null,
    });

    return {
      ok: true,
      rootFolderId,
      message: "Koneksi Google Drive sehat dan root folder tersedia.",
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi masalah saat memeriksa koneksi Google Drive.";

    await markConnectionError(activeConnection.id, message);
    return {
      ok: false,
      rootFolderId: activeConnection.rootFolderId ?? null,
      message,
    };
  }
}
