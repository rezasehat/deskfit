import "server-only";

import { createHash } from "node:crypto";
import { countMediaAssets, createMediaAsset, getMediaAssetById, listMediaForUser, logMediaAccess, softDeleteMediaAsset as softDeleteMediaAssetRecord, updateMediaAssetStatus, listRecentMedia } from "@/db/repositories/media.repository";
import { getActiveConnection, getConnectionById, getConnectionsForOwners, getLatestConnection, listFolderMaps, markConnectionDisconnected, markConnectionError, touchConnectionHealth, upsertConnection } from "@/db/repositories/storage.repository";
import { getAppRepository } from "@/db/repositories";
import { decryptSecret, encryptSecret } from "@/lib/storage/crypto";
import { sanitizeStorageErrorMessage, StorageConnectionError, StorageConsistencyError, StorageNotFoundError, StorageUnavailableError, StorageUploadError } from "@/lib/storage/errors";
import { getFolderPurposeForKind } from "@/lib/storage/folders";
import { getStorageProvider } from "@/lib/storage";
import { getExtensionFromMime, sanitizeFileName, validateUploadInput } from "@/lib/storage/mime";
import { GOOGLE_DRIVE_APP_ROOT_NAME, isGoogleDriveConfigured, isLiveMode } from "@/lib/runtime";
import { canAccessMediaAsset, isAdminEmail } from "@/features/storage/permissions";
import type { MediaAssetDto, StorageConnectionDto, StorageStatusDto } from "@/features/storage/dto";
import type { StorageConnectionWithSecrets, StorageHealthResult } from "@/lib/storage/types";
import type { AppUser, MediaAsset, MediaAssetKind, StorageConnection } from "@/types";

function computeChecksum(buffer: Buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function buildShadowViewer(input: {
  id: string;
  email?: string | null;
}): AppUser {
  return {
    id: input.id,
    email: input.email ?? "",
    fullName: null,
    avatarUrl: null,
    onboardingCompleted: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function buildHealthResult(input: {
  ok: boolean;
  message: string;
  checkedAt?: string;
  rootFolderExists?: boolean;
  tokenRefreshOk?: boolean;
  testUploadOk?: boolean;
}) {
  return {
    ok: input.ok,
    message: input.message,
    checkedAt: input.checkedAt ?? new Date().toISOString(),
    rootFolderExists: input.rootFolderExists,
    tokenRefreshOk: input.tokenRefreshOk,
    testUploadOk: input.testUploadOk,
  } satisfies StorageHealthResult;
}

function toConnectionDto(connection: StorageConnection | null): StorageConnectionDto | null {
  if (!connection) {
    return null;
  }

  return {
    provider: connection.provider,
    mode: connection.mode,
    status: connection.status,
    googleAccountEmail: connection.googleAccountEmail ?? null,
    rootFolderId: connection.rootFolderId ?? null,
    scope: connection.scope ?? null,
    lastCheckedAt: connection.lastCheckedAt ?? null,
    lastError: connection.lastError ?? null,
    isMock: connection.provider === "mock" || !isLiveMode() || !isGoogleDriveConfigured(),
  };
}

function toMediaAssetDto(asset: MediaAsset): MediaAssetDto {
  const mediaUrl = `/api/storage/media/${asset.id}`;

  return {
    id: asset.id,
    kind: asset.kind,
    originalName: asset.originalName,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    createdAt: asset.createdAt,
    status: asset.status,
    metadata: asset.metadata ?? null,
    url: mediaUrl,
    mediaUrl,
  };
}

function getStoredHealth(connection: StorageConnection | null): StorageHealthResult | null {
  if (!connection?.lastCheckedAt) {
    return null;
  }

  const ok = connection.status === "active" && !connection.lastError;

  return {
    ok,
    message:
      connection.lastError ??
      (ok
        ? "Koneksi storage terakhir terlihat sehat."
        : "Koneksi storage perlu diperiksa ulang."),
    checkedAt: connection.lastCheckedAt,
    rootFolderExists: Boolean(connection.rootFolderId),
    tokenRefreshOk: ok,
    testUploadOk: undefined,
  };
}

async function getConnectionForAsset(asset: MediaAsset) {
  const activeConnection = await getActiveConnection();
  if (activeConnection && activeConnection.provider === asset.storageProvider) {
    return activeConnection;
  }

  const assetConnection = await getConnectionById(asset.connectionId);
  if (assetConnection && assetConnection.status === "active") {
    return assetConnection;
  }

  throw new StorageUnavailableError(
    "Storage privat belum siap. Hubungi admin untuk menghubungkan Google Drive terlebih dahulu.",
  );
}

async function requireActiveConnection() {
  const connection = await getActiveConnection();
  if (!connection) {
    throw new StorageUnavailableError(
      "Storage privat belum siap. Hubungi admin untuk menghubungkan Google Drive terlebih dahulu.",
    );
  }

  if (connection.status !== "active" && connection.provider !== "mock") {
    throw new StorageUnavailableError(
      "Koneksi storage sedang tidak aktif. Coba lagi nanti atau minta admin melakukan reconnect.",
    );
  }

  return connection;
}

async function authorizeViewer(input: {
  assetId: string;
  viewer: AppUser;
  viewerEmail?: string | null;
}) {
  const asset = await getMediaAssetById(input.assetId);
  if (!asset || asset.deletedAt || asset.status !== "active") {
    throw new StorageNotFoundError();
  }

  if (!canAccessMediaAsset(input.viewer, asset, input.viewerEmail ?? input.viewer.email)) {
    throw new StorageNotFoundError();
  }

  const connection = await getConnectionForAsset(asset);
  return { asset, connection };
}

async function attachMealPhotoIfNeeded(input: {
  appUser: AppUser;
  kind: MediaAssetKind;
  relatedEntityId?: string | null;
  assetId: string;
  metadata?: Record<string, unknown> | null;
}) {
  if (input.kind !== "meal_photo" || !input.relatedEntityId) {
    return;
  }

  await getAppRepository().updateMealLog(input.appUser.id, input.relatedEntityId, {
    mealPhotoAssetId: input.assetId,
    metadata: {
      ...(input.metadata ?? {}),
      mealPhotoAssetId: input.assetId,
    },
  });
}

async function rollbackUploadedMedia(input: {
  connection: StorageConnectionWithSecrets;
  asset?: MediaAsset | null;
  driveFileId?: string | null;
}) {
  const provider = getStorageProvider();

  if (input.asset) {
    await softDeleteMediaAssetRecord(input.asset.id).catch(() => null);
  }

  if (input.driveFileId) {
    try {
      await provider.deleteFile({
        connection: input.connection,
        fileId: input.driveFileId,
        trash: true,
      });
    } catch (error) {
      console.warn("Storage rollback warning", {
        mediaAssetId: input.asset?.id ?? null,
        reason: sanitizeStorageErrorMessage(
          error,
          "Rollback file Google Drive belum selesai bersih.",
        ),
      });
    }
  }
}

async function markConnectionProblem(
  connectionId: string,
  error: unknown,
  fallback: string,
) {
  const safeMessage = sanitizeStorageErrorMessage(error, fallback);
  await markConnectionError(connectionId, safeMessage);
  return safeMessage;
}

export async function getStorageStatus(): Promise<StorageStatusDto> {
  const connection = await getLatestConnection();
  const folders = await listFolderMaps(24);

  return {
    connection: toConnectionDto(connection),
    folders,
    health: getStoredHealth(connection),
    demoMode: getStorageProvider().provider === "mock",
    diagnostics: {
      googleEnvConfigured: isGoogleDriveConfigured(),
      encryptionKeyConfigured: Boolean(process.env.GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY),
      activeConnectionPresent: Boolean(await getActiveConnection()),
      mediaAssetCount: await countMediaAssets(),
    },
  };
}

export async function getActiveStorageConnection() {
  return getActiveConnection();
}

export async function connectOwnerDrive(input: {
  ownerAppUser: AppUser;
  authorizationCode: string;
}) {
  const provider = getStorageProvider();
  const existingConnection = await getLatestConnection();
  const connected = await provider.connect({
    authorizationCode: input.authorizationCode,
  });

  const refreshToken =
    connected.refreshToken ??
    (existingConnection?.encryptedRefreshToken
      ? decryptSecret(existingConnection.encryptedRefreshToken)
      : null);

  if (!refreshToken) {
    throw new StorageConnectionError(
      "Google tidak mengirim refresh token. Hubungkan ulang dengan consent agar penyimpanan privat bisa dipakai stabil.",
    );
  }

  const connection = await upsertConnection({
    ownerAppUserId: input.ownerAppUser.id,
    provider: connected.provider,
    mode: "owner_drive",
    googleAccountEmail: connected.googleAccountEmail,
    encryptedRefreshToken: encryptSecret(refreshToken),
    encryptedAccessToken: connected.accessToken
      ? encryptSecret(connected.accessToken)
      : null,
    accessTokenExpiresAt: connected.accessTokenExpiresAt ?? null,
    scope: connected.scope,
    rootFolderId: existingConnection?.rootFolderId ?? null,
    status: "active",
    lastCheckedAt: new Date(),
    lastError: null,
  });

  if (!connection) {
    throw new StorageConnectionError("Koneksi storage belum berhasil disimpan.");
  }

  try {
    const rootFolderId = await provider.getOrCreateRootFolder(connection);
    await touchConnectionHealth({
      connectionId: connection.id,
      status: "active",
      rootFolderId,
      lastError: null,
    });

    return toConnectionDto({
      ...connection,
      rootFolderId,
      lastCheckedAt: new Date().toISOString(),
      lastError: null,
      status: "active",
    });
  } catch (error) {
    await markConnectionProblem(
      connection.id,
      error,
      "Root folder Google Drive belum berhasil dipastikan.",
    );
    throw new StorageConnectionError(
      "Google Drive berhasil terhubung, tetapi root folder belum siap. Coba health check atau reconnect dari halaman storage.",
    );
  }
}

export async function disconnectOwnerDrive() {
  const connection = await getLatestConnection();
  if (!connection) {
    return null;
  }

  const updated = await markConnectionDisconnected(connection.id);
  return toConnectionDto(updated);
}

export async function verifyAndRepairStorageConnection(): Promise<StorageHealthResult> {
  const provider = getStorageProvider();
  const connection = await requireActiveConnection();

  try {
    const rootFolderId = await provider.getOrCreateRootFolder(connection);
    await touchConnectionHealth({
      connectionId: connection.id,
      status: "active",
      rootFolderId,
      lastError: null,
    });

    return buildHealthResult({
      ok: true,
      message: "Koneksi storage sehat dan root folder tersedia.",
      rootFolderExists: true,
      tokenRefreshOk: true,
      testUploadOk: false,
    });
  } catch (error) {
    await markConnectionProblem(
      connection.id,
      error,
      "Terjadi masalah saat memeriksa koneksi storage.",
    );

    return buildHealthResult({
      ok: false,
      message:
        "Koneksi storage perlu diperiksa. Coba reconnect Google Drive dari halaman admin.",
      rootFolderExists: Boolean(connection.rootFolderId),
      tokenRefreshOk: false,
      testUploadOk: false,
    });
  }
}

export async function testStorageUpload(): Promise<StorageHealthResult> {
  const provider = getStorageProvider();
  const connection = await requireActiveConnection();

  try {
    const rootFolderId = await provider.getOrCreateRootFolder(connection);
    const buffer = Buffer.from(
      `DeskFit Coach storage health check ${new Date().toISOString()}\nRoot=${GOOGLE_DRIVE_APP_ROOT_NAME}`,
      "utf8",
    );
    const uploaded = await provider.uploadFile({
      connection,
      appUserId: connection.ownerAppUserId,
      folderId: rootFolderId,
      kind: "coach_attachment",
      originalName: "storage-health-check.txt",
      mimeType: "text/plain",
      fileExtension: "txt",
      buffer,
      checksumSha256: computeChecksum(buffer),
      metadata: {
        healthCheck: true,
      },
    });

    await provider.deleteFile({
      connection,
      fileId: uploaded.fileId,
      trash: true,
    });

    await touchConnectionHealth({
      connectionId: connection.id,
      status: "active",
      rootFolderId,
      lastError: null,
    });

    return buildHealthResult({
      ok: true,
      message: "Tes upload berhasil. Storage siap dipakai.",
      rootFolderExists: true,
      tokenRefreshOk: true,
      testUploadOk: true,
    });
  } catch (error) {
    await markConnectionProblem(
      connection.id,
      error,
      "Tes upload storage belum berhasil.",
    );

    return buildHealthResult({
      ok: false,
      message:
        "Tes upload belum berhasil. Coba health check atau reconnect Google Drive.",
      rootFolderExists: Boolean(connection.rootFolderId),
      tokenRefreshOk: false,
      testUploadOk: false,
    });
  }
}

export async function uploadUserMedia(input: {
  appUser: AppUser;
  uploadedByAppUser: AppUser;
  kind: MediaAssetKind;
  file: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
  };
  metadata?: Record<string, unknown> | null;
  relatedEntityId?: string | null;
}) {
  validateUploadInput(input.kind, input.file.mimeType, input.file.sizeBytes);

  const provider = getStorageProvider();
  const connection = await requireActiveConnection();
  const folderMap = await provider.ensureUserFolders({
    connection,
    appUserId: input.appUser.id,
  });
  const folderPurpose = getFolderPurposeForKind(input.kind);
  const targetFolderId = folderMap[folderPurpose];
  const checksumSha256 = computeChecksum(input.file.buffer);
  const fileExtension = getExtensionFromMime(input.file.mimeType);
  const safeOriginalName = sanitizeFileName(input.file.originalName);

  const uploadResult = await provider.uploadFile({
    connection,
    appUserId: input.appUser.id,
    folderId: targetFolderId,
    kind: input.kind,
    originalName: safeOriginalName,
    mimeType: input.file.mimeType,
    fileExtension,
    buffer: input.file.buffer,
    checksumSha256,
    metadata: input.metadata ?? null,
  });

  let asset: MediaAsset;

  try {
    asset = await createMediaAsset({
      appUserId: input.appUser.id,
      uploadedByAppUserId: input.uploadedByAppUser.id,
      storageProvider: provider.provider,
      connectionId: connection.id,
      kind: input.kind,
      driveFileId: uploadResult.fileId,
      driveParentFolderId: uploadResult.parentFolderId ?? targetFolderId,
      originalName: safeOriginalName,
      storedName: uploadResult.storedName,
      mimeType: uploadResult.mimeType,
      fileExtension,
      sizeBytes: uploadResult.sizeBytes,
      checksumSha256,
      width: null,
      height: null,
      visibility: "private",
      status: "active",
      metadata: {
        ...(input.metadata ?? {}),
        ...(input.relatedEntityId ? { relatedEntityId: input.relatedEntityId } : {}),
      },
    });
  } catch (error) {
    await rollbackUploadedMedia({
      connection,
      driveFileId: uploadResult.fileId,
    });

    throw error instanceof Error
      ? new StorageUploadError(
          sanitizeStorageErrorMessage(
            error,
            "Metadata file belum berhasil disimpan setelah upload.",
          ),
        )
      : new StorageUploadError();
  }

  try {
    await attachMealPhotoIfNeeded({
      appUser: input.appUser,
      kind: input.kind,
      relatedEntityId: input.relatedEntityId,
      assetId: asset.id,
      metadata: input.metadata ?? null,
    });
  } catch (error) {
    await rollbackUploadedMedia({
      connection,
      asset,
      driveFileId: asset.driveFileId,
    });

    throw new StorageConsistencyError(
      sanitizeStorageErrorMessage(
        error,
        "Foto berhasil diunggah, tetapi belum berhasil ditautkan ke log makan.",
      ),
    );
  }

  await logMediaAccess({
    mediaAssetId: asset.id,
    appUserId: input.uploadedByAppUser.id,
    action: "upload",
  });

  return toMediaAssetDto(asset);
}

export async function listUserMedia(input: {
  viewer: AppUser;
  viewerEmail?: string | null;
  appUserId?: string;
  kind?: MediaAssetKind;
  limit?: number;
}) {
  const targetUserId =
    input.appUserId && isAdminEmail(input.viewerEmail ?? input.viewer.email)
      ? input.appUserId
      : input.viewer.id;

  const assets = await listMediaForUser({
    appUserId: targetUserId,
    kind: input.kind,
    limit: input.limit,
  });

  return assets.map(toMediaAssetDto);
}

export async function getMediaAssetForViewer(
  mediaId: string,
  viewerAppUserId: string,
  viewerEmail?: string | null,
) {
  const asset = await getMediaAssetById(mediaId);
  if (!asset || asset.deletedAt || asset.status !== "active") {
    throw new StorageNotFoundError();
  }

  const viewer = {
    ...buildShadowViewer({
      id: viewerAppUserId,
      email: viewerEmail,
    }),
  } satisfies AppUser;

  if (!canAccessMediaAsset(viewer, asset, viewerEmail)) {
    throw new StorageNotFoundError();
  }

  return asset;
}

export async function streamMediaAssetForUser(input: {
  viewer: AppUser;
  viewerEmail?: string | null;
  assetId: string;
  download?: boolean;
}) {
  const provider = getStorageProvider();
  const { asset, connection } = await authorizeViewer(input);

  try {
    const fileStream = await provider.downloadFileStream({
      connection,
      fileId: asset.driveFileId,
    });

    await logMediaAccess({
      mediaAssetId: asset.id,
      appUserId: input.viewer.id,
      action: input.download ? "download" : "stream",
    });

    return {
      asset,
      fileStream,
    };
  } catch (error) {
    await updateMediaAssetStatus(asset.id, "error");
    throw error instanceof StorageNotFoundError
      ? error
      : new StorageNotFoundError();
  }
}

export async function softDeleteMediaAsset(
  mediaId: string,
  viewerAppUserId: string,
  viewerEmail?: string | null,
) {
  const viewer = buildShadowViewer({
    id: viewerAppUserId,
    email: viewerEmail,
  });
  const { asset, connection } = await authorizeViewer({
    assetId: mediaId,
    viewer,
    viewerEmail,
  });
  const provider = getStorageProvider();

  await softDeleteMediaAssetRecord(asset.id);

  try {
    await provider.deleteFile({
      connection,
      fileId: asset.driveFileId,
      trash: true,
    });
  } catch (error) {
    console.warn("Storage delete warning", {
      mediaId: asset.id,
      reason: error instanceof Error ? error.message : "unknown",
    });
  }

  await logMediaAccess({
    mediaAssetId: asset.id,
    appUserId: viewerAppUserId,
    action: "delete",
  });

  return { ok: true };
}

export async function deleteMediaAssetForUser(input: {
  viewer: AppUser;
  viewerEmail?: string | null;
  assetId: string;
}) {
  return softDeleteMediaAsset(input.assetId, input.viewer.id, input.viewerEmail ?? input.viewer.email);
}

export async function reconcileMissingDriveFile(assetId: string) {
  const provider = getStorageProvider();
  const asset = await getMediaAssetById(assetId);
  if (!asset) {
    return {
      ok: false,
      message: "Media asset tidak ditemukan.",
    };
  }

  const connection = await getConnectionForAsset(asset);
  const file = await provider.getFileMetadata({
    connection,
    fileId: asset.driveFileId,
  });

  if (!file || file.trashed) {
    await updateMediaAssetStatus(asset.id, "error");
    return {
      ok: true,
      message: "Metadata ditandai error karena file Drive tidak ditemukan.",
    };
  }

  return {
    ok: true,
    message: "File Drive masih ada dan metadata terlihat sinkron.",
  };
}

export async function reconcileOrphanedMetadata(limit = 5) {
  const provider = getStorageProvider();
  const connection = await getActiveConnection();
  if (!connection) {
    return {
      checked: 0,
      missing: 0,
      details: [] as Array<{ assetId: string; status: string }>,
    };
  }

  const recentAssets = await listRecentMedia(limit);
  const details: Array<{ assetId: string; status: string }> = [];
  let missing = 0;

  for (const asset of recentAssets) {
    const file = await provider.getFileMetadata({
      connection,
      fileId: asset.driveFileId,
    });

    if (!file || file.trashed) {
      missing += 1;
      details.push({ assetId: asset.id, status: "error" });
      await updateMediaAssetStatus(asset.id, "error");
    } else {
      details.push({ assetId: asset.id, status: "ok" });
    }
  }

  return {
    checked: recentAssets.length,
    missing,
    details,
  };
}

export async function runOwnerDriveConnectStatus() {
  const connection = await getLatestConnection();
  return toConnectionDto(connection);
}

export async function getStorageConnectionForScript() {
  const connection = await getLatestConnection();
  const owners = connection
    ? await getConnectionsForOwners([connection.ownerAppUserId])
    : [];

  return {
    connection,
    owners,
  };
}
