"use client";

import { useCallback, useEffect, useState } from "react";
import type { MediaAssetKind } from "@/types";
import type { MediaAssetDto } from "@/features/storage/dto";

interface MediaAssetsResponse {
  ok: boolean;
  error?: string;
  code?: string;
  assets?: MediaAssetDto[];
  asset?: MediaAssetDto;
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }

  return fallback;
}

function getFriendlyMediaError(
  payload: MediaAssetsResponse,
  fallback: string,
) {
  if (payload.code === "storage_unavailable") {
    return "Storage foto belum siap. Anda masih bisa lanjut tanpa lampiran, lalu coba lagi setelah admin menghubungkan Google Drive.";
  }

  if (payload.code === "storage_validation") {
    return getErrorMessage(payload, "File belum sesuai format atau ukurannya terlalu besar.");
  }

  if (payload.code === "storage_unauthorized") {
    return "Anda tidak memiliki akses ke file privat ini.";
  }

  return getErrorMessage(payload, fallback);
}

export function useMediaAssets(input: {
  kind: MediaAssetKind;
  limit?: number;
  enabled?: boolean;
}) {
  const { kind, limit = 12, enabled = true } = input;
  const [assets, setAssets] = useState<MediaAssetDto[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setAssets([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/storage/media?kind=${encodeURIComponent(kind)}&limit=${limit}`,
        {
          credentials: "same-origin",
          cache: "no-store",
        },
      );
      const payload = (await response.json().catch(() => ({}))) as MediaAssetsResponse;

      if (!response.ok || !payload.ok) {
        throw new Error(
          getFriendlyMediaError(payload, "Media privat belum bisa dimuat sekarang."),
        );
      }

      setAssets(payload.assets ?? []);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Media privat belum bisa dimuat sekarang.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [enabled, kind, limit]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const upload = useCallback(
    async (
      file: File,
      options?: {
        metadata?: Record<string, unknown> | null;
        relatedEntityId?: string | null;
        ownerId?: string | null;
      },
    ) => {
      setIsUploading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.set("kind", kind);
        formData.set("file", file);
        if (options?.metadata) {
          formData.set("metadata", JSON.stringify(options.metadata));
        }
        if (options?.relatedEntityId) {
          formData.set("relatedEntityId", options.relatedEntityId);
        }
        if (options?.ownerId) {
          formData.set("ownerId", options.ownerId);
        }

        const response = await fetch("/api/storage/upload", {
          method: "POST",
          body: formData,
          credentials: "same-origin",
        });
        const payload = (await response.json().catch(() => ({}))) as MediaAssetsResponse;

        if (!response.ok || !payload.ok || !payload.asset) {
          throw new Error(
            getFriendlyMediaError(payload, "Upload media belum berhasil. Coba lagi sebentar."),
          );
        }

        setAssets((current) => [payload.asset!, ...current].slice(0, limit));
        return payload.asset;
      } catch (requestError) {
        const nextError =
          requestError instanceof Error
            ? requestError.message
            : "Upload media belum berhasil. Coba lagi sebentar.";
        setError(nextError);
        throw requestError;
      } finally {
        setIsUploading(false);
      }
    },
    [kind, limit],
  );

  const remove = useCallback(async (assetId: string) => {
    setIsDeleting(assetId);
    setError(null);

    try {
      const response = await fetch(`/api/storage/media/${assetId}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => ({}))) as MediaAssetsResponse;

      if (!response.ok || !payload.ok) {
        throw new Error(
          getFriendlyMediaError(payload, "File belum bisa dihapus sekarang."),
        );
      }

      setAssets((current) => current.filter((asset) => asset.id !== assetId));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "File belum bisa dihapus sekarang.",
      );
      throw requestError;
    } finally {
      setIsDeleting(null);
    }
  }, []);

  return {
    assets,
    isLoading,
    isUploading,
    isDeleting,
    error,
    refresh,
    upload,
    remove,
  };
}
