import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import type { StorageConnectionDto } from "@/features/storage/dto";

export function StorageStatusCard({
  connection,
}: {
  connection: StorageConnectionDto | null;
}) {
  return (
    <Card>
      <SectionTitle
        title="Ringkasan koneksi"
        description="Informasi yang ditampilkan di sini hanya metadata aman, bukan token OAuth."
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          ["Provider", connection?.provider ?? "Google Drive"],
          ["Mode", connection?.mode ?? "owner_drive"],
          ["Status", connection?.isMock ? "demo" : connection?.status ?? "disconnected"],
          ["Akun Google", connection?.googleAccountEmail ?? "-"],
          ["Root folder", connection?.rootFolderId ?? "Belum dibuat"],
          ["Scope", connection?.scope ?? "-"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-[1rem] bg-muted/60 p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
            </div>
            <p className="mt-2 break-all text-sm font-medium">{value}</p>
          </div>
        ))}
      </div>
      {connection?.isMock ? (
        <div className="mt-4">
          <Badge>Mode demo</Badge>
        </div>
      ) : null}
    </Card>
  );
}
