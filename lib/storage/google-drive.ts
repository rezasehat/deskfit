import "server-only";

import {
  ensureUserFolders as ensureGoogleUserFolders,
  getDriveFileMetadata,
  getOrCreateRootFolder as getGoogleRootFolder,
  listRecentDriveFiles,
  streamDriveFile,
  trashDriveFile,
  uploadFileToDrive,
} from "@/lib/google/drive";
import { exchangeCodeForTokens } from "@/lib/google/oauth";
import { getExtensionFromMime } from "@/lib/storage/mime";
import type {
  OwnerDriveConnectInput,
  OwnerDriveConnectResult,
  StorageProviderAdapter,
} from "@/lib/storage/types";

export const googleDriveProvider: StorageProviderAdapter = {
  provider: "google_drive",

  async connect(input: OwnerDriveConnectInput): Promise<OwnerDriveConnectResult> {
    const result = await exchangeCodeForTokens(input.authorizationCode);

    return {
      provider: "google_drive",
      googleAccountEmail: result.googleAccountEmail,
      refreshToken: result.refreshToken,
      accessToken: result.accessToken,
      accessTokenExpiresAt: result.expiryDate,
      scope: result.scope,
      rootFolderId: null,
    };
  },

  async getStatus(connection) {
    if (!connection) {
      return {
        provider: "google_drive",
        connected: false,
        message: "Google Drive owner belum terhubung.",
      };
    }

    return {
      provider: "google_drive",
      connected: connection.status === "active",
      message:
        connection.status === "active"
          ? "Google Drive siap dipakai untuk file privat."
          : "Google Drive perlu dicek atau dihubungkan ulang.",
      rootFolderId: connection.rootFolderId ?? null,
      googleAccountEmail: connection.googleAccountEmail ?? null,
    };
  },

  async getOrCreateRootFolder(connection) {
    return getGoogleRootFolder(connection);
  },

  async ensureUserFolders({ connection, appUserId }) {
    return ensureGoogleUserFolders(appUserId, connection);
  },

  async uploadFile(input) {
    return uploadFileToDrive({
      connection: input.connection,
      appUserId: input.appUserId,
      kind: input.kind,
      mimeType: input.mimeType,
      extension:
        input.fileExtension?.replace(/^\./, "") ??
        getExtensionFromMime(input.mimeType) ??
        "bin",
      folderId: input.folderId,
      buffer: input.buffer,
      checksumSha256: input.checksumSha256 ?? null,
    });
  },

  async downloadFileStream({ connection, fileId }) {
    return streamDriveFile(connection, fileId);
  },

  async deleteFile({ connection, fileId }) {
    await trashDriveFile(connection, fileId);
  },

  async listUserFiles({ connection, appUserId, folderIds }) {
    const ensuredFolders = folderIds?.length
      ? folderIds
      : Object.values(await ensureGoogleUserFolders(appUserId, connection));
    const recentFiles = await listRecentDriveFiles(connection, 50);

    return recentFiles
      .filter((file) =>
        file.parents?.some((parentId) => ensuredFolders.includes(parentId)),
      )
      .map((file) => ({
        fileId: file.id ?? "",
        name: file.name ?? "file",
        mimeType: file.mimeType ?? "application/octet-stream",
        sizeBytes: file.size ? Number(file.size) : undefined,
        parentFolderId: file.parents?.[0] ?? null,
        trashed: Boolean(file.trashed),
      }));
  },

  async getFileMetadata({ connection, fileId }) {
    return getDriveFileMetadata(connection, fileId);
  },
};
