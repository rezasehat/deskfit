import { jsonError, jsonStorageError, jsonStorageOk, requireApiAppUser } from "@/app/api/_helpers";
import { uploadUserMedia } from "@/features/storage/service";
import {
  mediaMetadataSchema,
  uploadRouteKindSchema,
} from "@/features/storage/validation";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const kind = uploadRouteKindSchema.safeParse(formData.get("kind"));
  const relatedEntityId =
    typeof formData.get("relatedEntityId") === "string"
      ? String(formData.get("relatedEntityId"))
      : null;

  if (!(file instanceof File)) {
    return jsonError("File upload belum dipilih.");
  }

  if (!kind.success) {
    return jsonError("Kategori file belum valid.");
  }

  let metadata: Record<string, unknown> | null = null;
  const rawMetadata = formData.get("metadata");
  if (typeof rawMetadata === "string" && rawMetadata.trim()) {
    const safeParsedJson = (() => {
      try {
        return JSON.parse(rawMetadata);
      } catch {
        return null;
      }
    })();
    const parsed = mediaMetadataSchema.safeParse(safeParsedJson);
    if (!parsed.success) {
      return jsonError("Metadata file tidak valid.");
    }
    metadata = parsed.data;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!buffer.byteLength || file.size <= 0) {
    return jsonError("File kosong tidak bisa diunggah.");
  }

  try {
    const asset = await uploadUserMedia({
      appUser,
      uploadedByAppUser: appUser,
      kind: kind.data,
      file: {
        buffer,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      },
      metadata,
      relatedEntityId,
    });

    return jsonStorageOk({ asset }, 201);
  } catch (error) {
    return jsonStorageError(
      error,
      "Upload media belum berhasil. Coba lagi sebentar.",
    );
  }
}
