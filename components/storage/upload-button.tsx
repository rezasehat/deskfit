"use client";

import { useId, useRef } from "react";
import { Loader2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MediaAssetKind } from "@/types";

const acceptMap: Record<MediaAssetKind, string> = {
  progress_photo: "image/jpeg,image/png,image/webp",
  meal_photo: "image/jpeg,image/png,image/webp",
  report_export: "application/pdf,text/csv",
  coach_attachment: "application/pdf",
  avatar: "image/jpeg,image/png,image/webp",
};

export function UploadButton({
  kind,
  label,
  helper,
  selectedName,
  busy = false,
  disabled = false,
  onFileSelected,
}: {
  kind: MediaAssetKind;
  label: string;
  helper?: string;
  selectedName?: string | null;
  busy?: boolean;
  disabled?: boolean;
  onFileSelected: (file: File) => void | Promise<void>;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="rounded-[1.1rem] border border-dashed border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-medium">{label}</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {selectedName ?? helper ?? "Pilih file privat yang akan disimpan lewat storage app."}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
          {busy ? "Memproses..." : "Pilih file"}
        </Button>
      </div>
      <input
        id={inputId}
        ref={inputRef}
        className="sr-only"
        type="file"
        accept={acceptMap[kind]}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void onFileSelected(file);
        }}
      />
    </div>
  );
}
