import type {
  MediaAsset,
  StorageConnection,
  StorageFolderMap,
} from "@/types";
import type { StorageHealthResult } from "@/lib/storage/types";

export interface StorageConnectionDto {
  provider: StorageConnection["provider"];
  mode: StorageConnection["mode"];
  status: StorageConnection["status"];
  googleAccountEmail: string | null;
  rootFolderId: string | null;
  scope: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  isMock: boolean;
}

export interface MediaAssetDto {
  id: string;
  kind: MediaAsset["kind"];
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  status: MediaAsset["status"];
  metadata?: Record<string, unknown> | null;
  url: string;
  mediaUrl: string;
}

export interface StorageDiagnosticsDto {
  googleEnvConfigured: boolean;
  encryptionKeyConfigured: boolean;
  activeConnectionPresent: boolean;
  mediaAssetCount: number;
}

export interface StorageStatusDto {
  connection: StorageConnectionDto | null;
  folders: StorageFolderMap[];
  health: StorageHealthResult | null;
  demoMode: boolean;
  diagnostics: StorageDiagnosticsDto;
}
