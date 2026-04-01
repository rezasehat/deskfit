import { Readable } from "node:stream";
import { jsonError, jsonStorageError, jsonStorageOk, requireApiAppUser } from "@/app/api/_helpers";
import {
  deleteMediaAssetForUser,
  streamMediaAssetForUser,
} from "@/features/storage/service";
import { toStorageError } from "@/lib/storage/errors";

export const runtime = "nodejs";

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return new Response("Sesi tidak ditemukan.", { status: 401 });
  }

  const url = new URL(request.url);
  const shouldDownload = url.searchParams.get("download") === "1";
  const { id } = await context.params;

  try {
    const { asset, fileStream } = await streamMediaAssetForUser({
      viewer: appUser,
      assetId: id,
      download: shouldDownload,
    });
    const webStream = Readable.toWeb(
      fileStream.stream as Readable,
    ) as unknown as ReadableStream;
    const isInlineImage = asset.mimeType.startsWith("image/") && !shouldDownload;

    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": fileStream.mimeType,
        ...(fileStream.sizeBytes ?? asset.sizeBytes
          ? {
              "Content-Length": String(fileStream.sizeBytes ?? asset.sizeBytes),
            }
          : {}),
        "Content-Disposition": `${isInlineImage ? "inline" : "attachment"}; filename="${safeFileName(asset.originalName)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
      },
    });
  } catch (error) {
    const storageError = toStorageError(error);
    return new Response(storageError.message, {
      status: storageError.status,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const { id } = await context.params;

  try {
    await deleteMediaAssetForUser({
      viewer: appUser,
      assetId: id,
    });

    return jsonStorageOk({});
  } catch (error) {
    return jsonStorageError(
      error,
      "File belum bisa dihapus sekarang.",
    );
  }
}
