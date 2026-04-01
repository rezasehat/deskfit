import { jsonError, jsonStorageError, jsonStorageOk, requireApiAdminUser } from "@/app/api/_helpers";
import {
  getStorageStatus,
  testStorageUpload,
  verifyAndRepairStorageConnection,
} from "@/features/storage/service";
import { storageStatusActionSchema } from "@/features/storage/validation";

export const runtime = "nodejs";

export async function GET() {
  const admin = await requireApiAdminUser();
  if (!admin) {
    return jsonError("Akses admin dibutuhkan untuk melihat status storage.", 403);
  }

  try {
    const status = await getStorageStatus();
    return jsonStorageOk({ status });
  } catch (error) {
    return jsonStorageError(
      error,
      "Status storage belum bisa dimuat.",
    );
  }
}

export async function POST(request: Request) {
  const admin = await requireApiAdminUser();
  if (!admin) {
    return jsonError("Akses admin dibutuhkan untuk memeriksa storage.", 403);
  }

  const parsed = storageStatusActionSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return jsonError("Aksi storage tidak valid.");
  }

  try {
    const health =
      parsed.data.action === "test_upload"
        ? await testStorageUpload()
        : await verifyAndRepairStorageConnection();
    const status = await getStorageStatus();

    return jsonStorageOk({ status, health });
  } catch (error) {
    return jsonStorageError(
      error,
      "Aksi storage belum berhasil.",
    );
  }
}
