"use client";

import { FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatNumber } from "@/lib/utils";
import { PrivateImage } from "@/components/storage/private-image";
import type { MediaAssetDto } from "@/features/storage/dto";

function MediaListSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="space-y-2 rounded-[1rem] border border-border bg-card p-3">
          <Skeleton className="h-28 w-full rounded-[0.9rem]" />
          <Skeleton className="h-4 w-3/4 rounded-full" />
          <Skeleton className="h-3 w-1/2 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function MediaList({
  title,
  description,
  assets,
  isLoading,
  error,
  emptyTitle,
  emptyDescription,
  onDelete,
  deletingId,
}: {
  title: string;
  description: string;
  assets: MediaAssetDto[];
  isLoading?: boolean;
  error?: string | null;
  emptyTitle: string;
  emptyDescription: string;
  onDelete?: (assetId: string) => void | Promise<void>;
  deletingId?: string | null;
}) {
  return (
    <div>
      <SectionTitle title={title} description={description} />

      <div className="mt-4">
        {isLoading ? <MediaListSkeleton /> : null}

        {!isLoading && error ? (
          <EmptyState
            title="Media belum bisa ditampilkan"
            description={error}
          />
        ) : null}

        {!isLoading && !error && !assets.length ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
          />
        ) : null}

        {!isLoading && !error && assets.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {assets.map((asset) => {
              const isImage = asset.mimeType.startsWith("image/");

              return (
                <div
                  key={asset.id}
                  className="rounded-[1rem] border border-border bg-card p-3"
                >
                  {isImage ? (
                    <PrivateImage
                      mediaId={asset.id}
                      alt={asset.originalName}
                      className="h-28"
                    />
                  ) : (
                    <div className="flex h-28 items-center justify-center rounded-[0.9rem] bg-muted/70 text-muted-foreground">
                      <FileText className="h-8 w-8" />
                    </div>
                  )}

                  <div className="mt-3">
                    <p className="line-clamp-1 text-sm font-medium">{asset.originalName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(asset.createdAt)} • {formatNumber(Math.max(1, Math.round(asset.sizeBytes / 1024)))} KB
                    </p>
                  </div>

                  {onDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-3 w-full"
                      disabled={deletingId === asset.id}
                      onClick={() => void onDelete(asset.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                      {deletingId === asset.id ? "Menghapus..." : "Hapus"}
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
