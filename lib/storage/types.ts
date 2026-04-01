import type {
  MediaAssetKind,
  StorageConnection,
  StorageFolderPurpose,
  StorageProvider,
} from "@/types";

export interface StorageHealthResult {
  ok: boolean;
  message: string;
  checkedAt: string;
  rootFolderExists?: boolean;
  tokenRefreshOk?: boolean;
  testUploadOk?: boolean;
}

export interface OwnerDriveConnectInput {
  authorizationCode: string;
}

export interface OwnerDriveConnectResult {
  provider: StorageProvider;
  googleAccountEmail: string;
  refreshToken: string | null;
  accessToken: string | null;
  accessTokenExpiresAt: Date | null;
  scope: string;
  rootFolderId?: string | null;
}

export interface UserFolderMapResult {
  root: string;
  progress_photos: string;
  meal_photos: string;
  exports: string;
}

export interface StorageConnectionWithSecrets extends StorageConnection {
  encryptedRefreshToken: string;
  encryptedAccessToken?: string | null;
  accessTokenExpiresAt?: Date | string | null;
}

export interface StorageUploadInput {
  connection: StorageConnectionWithSecrets;
  appUserId: string;
  folderId: string;
  kind: MediaAssetKind;
  originalName: string;
  mimeType: string;
  fileExtension?: string | null;
  buffer: Buffer;
  checksumSha256?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface StorageUploadResult {
  fileId: string;
  parentFolderId?: string | null;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StorageFileInfo {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
  parentFolderId?: string | null;
  trashed?: boolean;
}

export interface StorageDownloadResult {
  stream: NodeJS.ReadableStream;
  mimeType: string;
  fileName: string;
  sizeBytes?: number;
}

export interface StorageProviderStatus {
  provider: StorageProvider;
  connected: boolean;
  message: string;
  rootFolderId?: string | null;
  googleAccountEmail?: string | null;
}

export interface StorageProviderAdapter {
  readonly provider: StorageProvider;
  connect(input: OwnerDriveConnectInput): Promise<OwnerDriveConnectResult>;
  getStatus(connection: StorageConnection | null): Promise<StorageProviderStatus>;
  getOrCreateRootFolder(connection: StorageConnectionWithSecrets): Promise<string>;
  ensureUserFolders(input: {
    connection: StorageConnectionWithSecrets;
    appUserId: string;
    existingFolders?: Partial<Record<StorageFolderPurpose, string>>;
  }): Promise<UserFolderMapResult>;
  uploadFile(input: StorageUploadInput): Promise<StorageUploadResult>;
  downloadFileStream(input: {
    connection: StorageConnectionWithSecrets;
    fileId: string;
  }): Promise<StorageDownloadResult>;
  deleteFile(input: {
    connection: StorageConnectionWithSecrets;
    fileId: string;
    trash?: boolean;
  }): Promise<void>;
  listUserFiles(input: {
    connection: StorageConnectionWithSecrets;
    appUserId: string;
    folderIds?: string[];
  }): Promise<StorageFileInfo[]>;
  getFileMetadata(input: {
    connection: StorageConnectionWithSecrets;
    fileId: string;
  }): Promise<StorageFileInfo | null>;
}
