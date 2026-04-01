"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, RefreshCcw, ShieldCheck, TestTube2, Unplug } from "lucide-react";
import { ScreenShell } from "@/components/layout/screen-shell";
import { StorageHealthCard } from "@/components/storage/storage-health-card";
import { StorageStatusCard } from "@/components/storage/storage-status-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionTitle } from "@/components/ui/section-title";
import { StatusBanner } from "@/components/ui/status-banner";
import type { StorageStatusDto } from "@/features/storage/dto";

function getFlashBanner(flash: string | null) {
  switch (flash) {
    case "connected":
      return {
        tone: "success" as const,
        title: "Google Drive berhasil terhubung",
        description: "Storage privat sekarang siap dipakai untuk foto progres, foto makan, dan export laporan.",
      };
    case "connect-failed":
      return {
        tone: "warning" as const,
        title: "Koneksi Google Drive belum selesai",
        description: "Coba hubungkan ulang. Bila Google tidak memberi refresh token, gunakan reconnect dengan consent ulang.",
      };
    case "oauth-denied":
      return {
        tone: "warning" as const,
        title: "Izin Google Drive dibatalkan",
        description: "Koneksi belum dibuat. Anda bisa mencoba lagi kapan saja dari halaman ini.",
      };
    case "invalid-state":
      return {
        tone: "warning" as const,
        title: "Sesi koneksi storage tidak valid",
        description: "Ulangi proses connect dari halaman ini agar sesi OAuth dibuat ulang dengan aman.",
      };
    case "demo":
      return {
        tone: "highlight" as const,
        title: "Mode mock storage aktif",
        description: "Variabel Google Drive belum lengkap, jadi upload saat ini memakai provider mock lokal.",
      };
    case "forbidden":
      return {
        tone: "warning" as const,
        title: "Akses admin dibutuhkan",
        description: "Hanya email admin yang diizinkan menghubungkan atau memutus owner Drive.",
      };
    default:
      return null;
  }
}

async function readStatus() {
  const response = await fetch("/api/integrations/google-drive/status", {
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.error ?? "Status storage belum bisa dimuat.");
  }

  return payload.status as StorageStatusDto;
}

export function StorageSettingsScreen({
  initialStatus,
  flash,
}: {
  initialStatus: StorageStatusDto;
  flash: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "warning" | "highlight" | "info";
    title: string;
    description: string;
  } | null>(getFlashBanner(flash));

  const connection = status.connection;

  const summaryBadge = useMemo(() => {
    if (!connection) return "Disconnected";
    if (connection.isMock) return "Mock";
    return connection.status === "active" ? "Connected" : connection.status;
  }, [connection]);

  const runAction = async (action: "refresh" | "health_check" | "test_upload" | "disconnect") => {
    setBusyAction(action);
    setFeedback(null);

    try {
      if (action === "refresh") {
        const nextStatus = await readStatus();
        setStatus(nextStatus);
        setFeedback({
          tone: "info",
          title: "Status storage diperbarui",
          description: "Informasi koneksi, folder, dan kesehatan storage sudah dimuat ulang.",
        });
        return;
      }

      const response = await fetch(
        action === "disconnect"
          ? "/api/integrations/google-drive/disconnect"
          : "/api/integrations/google-drive/status",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body:
            action === "disconnect"
              ? JSON.stringify({})
              : JSON.stringify({ action }),
        },
      );
      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "Aksi storage belum berhasil.");
      }

      setStatus(payload.status as StorageStatusDto);
      setFeedback({
        tone: action === "disconnect" ? "highlight" : "success",
        title:
          action === "disconnect"
            ? "Koneksi storage diputuskan"
            : action === "test_upload"
              ? "Tes upload berhasil"
              : "Health check selesai",
        description:
          action === "disconnect"
            ? "Metadata koneksi disetel ke disconnected. Hubungkan ulang saat Anda ingin memakai Google Drive lagi."
            : (payload.health?.message as string | undefined) ??
              "Storage terlihat sehat dan siap dipakai.",
      });
    } catch (actionError) {
      setFeedback({
        tone: "warning",
        title: "Aksi storage belum berhasil",
        description:
          actionError instanceof Error
            ? actionError.message
            : "Coba lagi sebentar atau reconnect Google Drive bila diperlukan.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <ScreenShell
      eyebrow="Storage Admin"
      title="Google Drive privat untuk file pengguna"
      description="Halaman ini mengelola satu koneksi owner Drive untuk menyimpan file privat seluruh pengguna selama tahap MVP."
      actions={<Badge>{summaryBadge}</Badge>}
    >
      {status.demoMode ? (
        <StatusBanner
          tone="highlight"
          title="Mode mock storage aktif"
          description="App tetap berjalan tanpa kredensial Google. Upload disimpan lewat provider mock agar flow UI masih bisa dites."
        />
      ) : null}

      {feedback ? (
        <StatusBanner
          tone={feedback.tone}
          title={feedback.title}
          description={feedback.description}
        />
      ) : null}

      <Card>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <h2 className="font-semibold">Owner Drive connection</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Semua file user tetap privat dan hanya diakses lewat backend app. Token Google tidak pernah dikirim ke browser.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {status.demoMode
                ? "Mode demo aktif. Anda tetap bisa mencoba upload, preview, dan health check lewat provider mock."
                : "Gunakan connect atau reconnect hanya dari akun admin yang diizinkan di environment variable."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busyAction !== null || status.demoMode}
              onClick={() => {
                window.location.assign("/api/integrations/google-drive/connect");
              }}
            >
              <ExternalLink className="h-4 w-4" />
              {status.demoMode
                ? "Google env belum lengkap"
                : connection
                  ? "Reconnect Drive"
                  : "Connect Google Drive"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busyAction !== null}
              onClick={() => void runAction("refresh")}
            >
              <RefreshCcw className="h-4 w-4" />
              Refresh
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busyAction !== null || !connection}
              onClick={() => void runAction("health_check")}
            >
              <CheckCircle2 className="h-4 w-4" />
              Health check
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busyAction !== null || !connection}
              onClick={() => void runAction("test_upload")}
            >
              <TestTube2 className="h-4 w-4" />
              Test upload
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={busyAction !== null || !connection}
              onClick={() => void runAction("disconnect")}
            >
              <Unplug className="h-4 w-4" />
              Disconnect
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.04fr_0.96fr]">
        <StorageStatusCard connection={connection} />
        <StorageHealthCard status={status} />
      </div>

      {!connection ? (
        <EmptyState
          title="Belum ada koneksi storage aktif"
          description="Hubungkan Google Drive owner agar foto progres, foto makan, dan export laporan bisa disimpan secara privat."
        />
      ) : null}

      <Card>
        <SectionTitle
          title="Folder map yang sudah tercache"
          description="Folder user dibuat lazily saat upload pertama, lalu disimpan di Neon agar request berikutnya lebih cepat."
        />
        <div className="mt-4 space-y-3">
          {status.folders.length ? (
            status.folders.map((folder) => (
              <div
                key={folder.id}
                className="rounded-[1rem] border border-border bg-card px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{folder.purpose.replaceAll("_", " ")}</p>
                  <Badge className="border border-border bg-background text-foreground">
                    {folder.appUserId.slice(0, 8)}
                  </Badge>
                </div>
                <p className="mt-2 break-all text-sm text-muted-foreground">{folder.driveFolderId}</p>
              </div>
            ))
          ) : (
            <EmptyState
              title="Belum ada folder user yang dibuat"
              description="Folder akan muncul setelah ada upload pertama dari pengguna."
            />
          )}
        </div>
      </Card>
    </ScreenShell>
  );
}
