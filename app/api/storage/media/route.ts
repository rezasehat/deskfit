import { jsonError, jsonStorageError, jsonStorageOk, requireApiAppUser } from "@/app/api/_helpers";
import { listUserMediaQuery } from "@/features/storage/queries";
import { listMediaQuerySchema } from "@/features/storage/validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const url = new URL(request.url);
  const parsed = listMediaQuerySchema.safeParse({
    kind: url.searchParams.get("kind") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return jsonError("Filter media tidak valid.");
  }

  try {
    const assets = await listUserMediaQuery({
      viewer: appUser,
      kind: parsed.data.kind,
      limit: parsed.data.limit,
    });

    return jsonStorageOk({ assets });
  } catch (error) {
    return jsonStorageError(
      error,
      "Media privat belum bisa dimuat sekarang.",
    );
  }
}
