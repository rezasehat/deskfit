"use client";

import { FlaskConical } from "lucide-react";
import { useAppStore } from "@/components/providers/app-store-provider";

export function DemoBanner() {
  const { state } = useAppStore();

  if (state.mode === "live") {
    return null;
  }

  return (
    <div className="container-app mx-auto px-4 pt-4">
      <div className="flex items-start gap-3 rounded-[1.25rem] border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
        <div className="rounded-full bg-amber-100 p-2 text-amber-700">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {state.mode === "mock" ? "Mode mock + Neon belum lengkap" : "Mode demo aktif"}
          </p>
          <p className="mt-1 text-sm text-amber-900/80">
            Data yang Anda lihat aman untuk eksplorasi. Jalur ini cocok untuk mencoba onboarding,
            dashboard, dan engine rekomendasi tanpa login production.
          </p>
        </div>
      </div>
    </div>
  );
}
