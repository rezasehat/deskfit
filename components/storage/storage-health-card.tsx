import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { StatusBanner } from "@/components/ui/status-banner";
import { formatDate } from "@/lib/utils";
import type { StorageStatusDto } from "@/features/storage/dto";

export function StorageHealthCard({
  status,
}: {
  status: StorageStatusDto;
}) {
  return (
    <Card>
      <SectionTitle
        title="Health & diagnostics"
        description="Dipakai untuk mendeteksi token invalid, root folder hilang, dan kesiapan environment."
      />
      <div className="mt-4 space-y-3">
        <div className="rounded-[1rem] bg-muted/60 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Last checked</p>
          <p className="mt-2 text-sm font-medium">
            {status.connection?.lastCheckedAt ? formatDate(status.connection.lastCheckedAt) : "Belum pernah"}
          </p>
        </div>
        <div className="rounded-[1rem] bg-muted/60 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Status message</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {status.health?.message ?? status.connection?.lastError ?? "Belum ada laporan kesehatan storage."}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[1rem] bg-muted/60 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Google env</p>
            <p className="mt-2 text-sm font-medium">
              {status.diagnostics.googleEnvConfigured ? "Tersedia" : "Belum lengkap"}
            </p>
          </div>
          <div className="rounded-[1rem] bg-muted/60 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Encryption key</p>
            <p className="mt-2 text-sm font-medium">
              {status.diagnostics.encryptionKeyConfigured ? "Tersedia" : "Belum tersedia"}
            </p>
          </div>
          <div className="rounded-[1rem] bg-muted/60 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Connection row</p>
            <p className="mt-2 text-sm font-medium">
              {status.diagnostics.activeConnectionPresent ? "Aktif" : "Belum ada"}
            </p>
          </div>
          <div className="rounded-[1rem] bg-muted/60 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Media assets</p>
            <p className="mt-2 text-sm font-medium">{status.diagnostics.mediaAssetCount}</p>
          </div>
        </div>
        {status.connection?.lastError ? (
          <StatusBanner
            tone="warning"
            title="Storage perlu perhatian"
            description={status.connection.lastError}
          />
        ) : null}
      </div>
    </Card>
  );
}
