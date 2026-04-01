import type {
  MediaAccessLog,
  MediaAsset,
  StorageConnection,
  StorageFolderMap,
} from "@/types";

interface MockStoredFile {
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  buffer: number[];
  parentFolderId?: string | null;
}

interface MockStorageState {
  connection: StorageConnection | null;
  mediaAssets: MediaAsset[];
  folderMap: StorageFolderMap[];
  accessLogs: MediaAccessLog[];
  files: Record<string, MockStoredFile>;
}

declare global {
  var __deskfitMockStorageState: MockStorageState | undefined;
}

function createInitialState(): MockStorageState {
  return {
    connection: {
      id: "mock-storage-connection",
      provider: "mock",
      mode: "owner_drive",
      ownerAppUserId: "demo-rani",
      googleAccountEmail: "mock-storage@deskfit.local",
      scope: "mock",
      rootFolderId: "mock-root-folder",
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastCheckedAt: new Date().toISOString(),
      lastError: null,
    },
    mediaAssets: [],
    folderMap: [],
    accessLogs: [],
    files: {},
  };
}

function cloneState<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getMockStorageState() {
  if (!globalThis.__deskfitMockStorageState) {
    globalThis.__deskfitMockStorageState = createInitialState();
  }

  return globalThis.__deskfitMockStorageState;
}

export function readMockStorageState() {
  return cloneState(getMockStorageState());
}

export function writeMockStorageState(nextState: MockStorageState) {
  globalThis.__deskfitMockStorageState = cloneState(nextState);
  return readMockStorageState();
}

export function updateMockStorageState(
  updater: (current: MockStorageState) => MockStorageState,
) {
  return writeMockStorageState(updater(readMockStorageState()));
}

export function resetMockStorageState() {
  return writeMockStorageState(createInitialState());
}
