import "server-only";

import { Readable } from "node:stream";
import { updateMockStorageState } from "@/data/mock/storage";
import type {
  StorageProviderAdapter,
} from "@/lib/storage/types";
import type { StorageConnection, StorageFolderPurpose } from "@/types";

function nowIso() {
  return new Date().toISOString();
}

function createFolderId(appUserId: string, purpose: StorageFolderPurpose) {
  return `mock-folder-${appUserId}-${purpose}`;
}

function buildMockConnection(connection: StorageConnection | null): StorageConnection {
  return (
    connection ?? {
      id: "mock-storage-connection",
      provider: "mock",
      mode: "owner_drive",
      ownerAppUserId: "demo-rani",
      googleAccountEmail: "mock-storage@deskfit.local",
      scope: "mock",
      rootFolderId: "mock-root-folder",
      status: "active",
      createdAt: nowIso(),
      updatedAt: nowIso(),
      lastCheckedAt: nowIso(),
      lastError: null,
    }
  );
}

export const mockStorageProvider: StorageProviderAdapter = {
  provider: "mock",

  async connect() {
    return {
      provider: "mock",
      googleAccountEmail: "mock-storage@deskfit.local",
      refreshToken: "mock-refresh-token",
      accessToken: null,
      accessTokenExpiresAt: null,
      scope: "mock",
      rootFolderId: "mock-root-folder",
    };
  },

  async getStatus(connection) {
    const safeConnection = buildMockConnection(connection);
    return {
      provider: "mock",
      connected: true,
      message: "Mock storage aktif untuk demo dan local development.",
      rootFolderId: safeConnection.rootFolderId ?? "mock-root-folder",
      googleAccountEmail: safeConnection.googleAccountEmail,
    };
  },

  async getOrCreateRootFolder() {
    return "mock-root-folder";
  },

  async ensureUserFolders({ appUserId }) {
    return updateMockStorageState((current) => {
      const nextFolderMap = [...current.folderMap];

      const ensurePurpose = (purpose: StorageFolderPurpose) => {
        const existing = nextFolderMap.find(
          (item) => item.appUserId === appUserId && item.purpose === purpose,
        );
        if (existing) return existing.driveFolderId;

        const folderId = createFolderId(appUserId, purpose);
        nextFolderMap.push({
          id: `mock-map-${appUserId}-${purpose}`,
          appUserId,
          purpose,
          driveFolderId: folderId,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
        return folderId;
      };

      ensurePurpose("root");
      ensurePurpose("progress_photos");
      ensurePurpose("meal_photos");
      ensurePurpose("exports");

      current.folderMap = nextFolderMap;
      return current;
    }).folderMap.reduce(
      (acc, item) => {
        if (item.appUserId !== appUserId) return acc;
        if (item.purpose === "root") acc.root = item.driveFolderId;
        if (item.purpose === "progress_photos") acc.progress_photos = item.driveFolderId;
        if (item.purpose === "meal_photos") acc.meal_photos = item.driveFolderId;
        if (item.purpose === "exports") acc.exports = item.driveFolderId;
        return acc;
      },
      {
        root: createFolderId(appUserId, "root"),
        progress_photos: createFolderId(appUserId, "progress_photos"),
        meal_photos: createFolderId(appUserId, "meal_photos"),
        exports: createFolderId(appUserId, "exports"),
      },
    );
  },

  async uploadFile(input) {
    const fileId = `mock-file-${crypto.randomUUID()}`;
    const storedName = `${Date.now()}-${input.originalName.replace(/\s+/g, "-").toLowerCase()}`;

    updateMockStorageState((current) => ({
      ...current,
      files: {
        ...current.files,
        [fileId]: {
          fileId,
          name: storedName,
          mimeType: input.mimeType,
          sizeBytes: input.buffer.byteLength,
          buffer: Array.from(input.buffer),
          parentFolderId: input.folderId,
        },
      },
    }));

    return {
      fileId,
      parentFolderId: input.folderId,
      storedName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.byteLength,
    };
  },

  async downloadFileStream({ fileId }) {
    const state = updateMockStorageState((current) => current);
    const file = state.files[fileId];
    if (!file) {
      throw new Error("Mock file not found.");
    }

    return {
      stream: Readable.from(Buffer.from(file.buffer)),
      mimeType: file.mimeType,
      fileName: file.name,
      sizeBytes: file.sizeBytes,
    };
  },

  async deleteFile({ fileId }) {
    updateMockStorageState((current) => {
      const nextFiles = { ...current.files };
      delete nextFiles[fileId];
      return {
        ...current,
        files: nextFiles,
      };
    });
  },

  async listUserFiles({ appUserId, folderIds }) {
    const state = updateMockStorageState((current) => current);
    return Object.values(state.files)
      .filter((file) => {
        if (folderIds?.length) {
          return folderIds.includes(file.parentFolderId ?? "");
        }
        return file.parentFolderId?.includes(appUserId);
      })
      .map((file) => ({
        fileId: file.fileId,
        name: file.name,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        parentFolderId: file.parentFolderId,
        trashed: false,
      }));
  },

  async getFileMetadata({ fileId }) {
    const state = updateMockStorageState((current) => current);
    const file = state.files[fileId];
    if (!file) return null;

    return {
      fileId: file.fileId,
      name: file.name,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      parentFolderId: file.parentFolderId,
      trashed: false,
    };
  },
};
