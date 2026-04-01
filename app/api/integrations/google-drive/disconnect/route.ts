import { jsonError, jsonStorageError, jsonStorageOk, requireApiAdminUser } from "@/app/api/_helpers";
import { disconnectOwnerDrive, getStorageStatus } from "@/features/storage/service";

export const runtime = "nodejs";

export async function POST() {
  const admin = await requireApiAdminUser();
  if (!admin) {
    return jsonError("Akses admin dibutuhkan untuk memutuskan koneksi storage.", 403);
  }

  try {
    await disconnectOwnerDrive();
    const status = await getStorageStatus();

    return jsonStorageOk({ status });
  } catch (error) {
    return jsonStorageError(
      error,
      "Koneksi storage belum berhasil diputuskan.",
    );
  }
}
