"use client";

import { useMemo, useState } from "react";
import { ImageOff, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function PrivateImage({
  mediaId,
  alt,
  className,
}: {
  mediaId: string;
  alt: string;
  className?: string;
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const src = useMemo(
    () => `/api/storage/media/${mediaId}?v=${attempt}`,
    [attempt, mediaId],
  );

  return (
    <div className={`relative overflow-hidden rounded-[0.9rem] bg-muted ${className ?? ""}`}>
      {isLoading && !hasError ? (
        <Skeleton className="absolute inset-0 h-full w-full rounded-[0.9rem]" />
      ) : null}

      {hasError ? (
        <div className="flex h-full min-h-24 flex-col items-center justify-center gap-2 px-3 text-center text-muted-foreground">
          <ImageOff className="h-6 w-6" />
          <p className="text-xs">Preview belum bisa dimuat</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setHasError(false);
              setIsLoading(true);
              setAttempt((current) => current + 1);
            }}
          >
            <RefreshCcw className="h-4 w-4" />
            Coba lagi
          </Button>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={`h-full w-full object-cover ${isLoading ? "opacity-0" : "opacity-100"}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setHasError(true);
            setIsLoading(false);
          }}
        />
      )}
    </div>
  );
}
