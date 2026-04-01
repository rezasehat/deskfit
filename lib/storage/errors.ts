export class StorageError extends Error {
  constructor(
    message: string,
    public readonly status = 500,
    public readonly code = "storage_error",
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class StorageUnavailableError extends StorageError {
  constructor(message = "Storage sementara belum tersedia.") {
    super(message, 503, "storage_unavailable");
  }
}

export class StorageUnauthorizedError extends StorageError {
  constructor(message = "Anda tidak berizin mengakses file ini.") {
    super(message, 403, "storage_unauthorized");
  }
}

export class StorageValidationError extends StorageError {
  constructor(message = "File upload tidak valid.") {
    super(message, 400, "storage_validation");
  }
}

export class StorageConnectionError extends StorageError {
  constructor(message = "Koneksi storage bermasalah.") {
    super(message, 500, "storage_connection");
  }
}

export class StorageUploadError extends StorageError {
  constructor(message = "Upload file belum berhasil.") {
    super(message, 500, "storage_upload");
  }
}

export class StorageNotFoundError extends StorageError {
  constructor(message = "File tidak ditemukan.") {
    super(message, 404, "storage_not_found");
  }
}

export class StorageConsistencyError extends StorageError {
  constructor(message = "Metadata storage tidak konsisten.") {
    super(message, 409, "storage_consistency");
  }
}

export function sanitizeStorageErrorMessage(
  error: unknown,
  fallback = "Terjadi masalah pada storage.",
) {
  const rawMessage =
    error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const normalized = rawMessage.toLowerCase();

  if (!rawMessage) {
    return fallback;
  }

  if (normalized.includes("invalid_grant") || normalized.includes("invalid_client")) {
    return "Koneksi Google Drive perlu dihubungkan ulang oleh admin.";
  }

  if (
    normalized.includes("insufficient") ||
    normalized.includes("permission") ||
    normalized.includes("forbidden")
  ) {
    return "Google Drive menolak aksi ini. Coba lagi sebentar atau hubungkan ulang storage.";
  }

  if (normalized.includes("quota") || normalized.includes("storage quota")) {
    return "Penyimpanan Google Drive sedang mencapai batas. Hubungi admin untuk mengecek kapasitas.";
  }

  if (normalized.includes("file not found") || normalized.includes("not found")) {
    return "File privat tidak ditemukan.";
  }

  if (
    normalized.includes("econnreset") ||
    normalized.includes("etimedout") ||
    normalized.includes("network") ||
    normalized.includes("socket")
  ) {
    return "Koneksi ke storage sedang bermasalah. Coba lagi sebentar.";
  }

  return fallback;
}

export function toStorageError(error: unknown, fallback?: string) {
  if (error instanceof StorageError) {
    return error;
  }

  return new StorageError(
    sanitizeStorageErrorMessage(error, fallback ?? "Terjadi masalah pada storage."),
  );
}
