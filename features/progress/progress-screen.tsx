"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { NotebookPen, Trophy } from "lucide-react";
import { AuthRequiredState } from "@/components/auth/auth-required-state";
import { ScreenShell } from "@/components/layout/screen-shell";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RingProgress } from "@/components/ui/ring-progress";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import { MediaFileButton } from "@/features/storage/media-file-button";
import { MediaGallery } from "@/features/storage/media-gallery";
import { useIsClient } from "@/hooks/use-is-client";
import { useMediaAssets } from "@/hooks/use-media-assets";
import { formatDate } from "@/lib/utils";

export function ProgressScreen() {
  const { activeProfile, state } = useAppStore();
  const isClient = useIsClient();
  const [mediaFeedback, setMediaFeedback] = useState<{
    tone: "success" | "warning" | "info";
    title: string;
    description: string;
  } | null>(null);
  const {
    assets: progressPhotos,
    isLoading: photosLoading,
    isUploading: photosUploading,
    isDeleting: deletingPhotoId,
    error: photosError,
    upload: uploadProgressPhoto,
    remove: removeProgressPhoto,
  } = useMediaAssets({
    kind: "progress_photo",
    enabled: Boolean(activeProfile),
    limit: 9,
  });

  if (!activeProfile) {
    return (
      <ScreenShell
        eyebrow="Progres"
        title="Lihat perubahan dengan lebih adil"
        description="Aktifkan profil agar grafik progres dan review mingguan bisa ditampilkan."
      >
        <AuthRequiredState />
      </ScreenShell>
    );
  }

  const entries = state.progressEntries.filter((item) => item.userId === activeProfile.id);
  const review = state.weeklyReviews.find((item) => item.userId === activeProfile.id);
  const chartData = entries.map((entry) => ({
    date: formatDate(entry.date),
    berat: entry.weightKg,
    pinggang: entry.waistCm,
    langkah: entry.steps,
    break: entry.sedentaryBreaksCompleted,
    air: entry.waterMl,
    energi: entry.energy,
  }));
  const nonScaleWins = entries.map((entry) => entry.nonScaleWin).filter(Boolean);

  const renderChartPlaceholder = () => <Skeleton className="h-72 w-full rounded-[1.25rem]" />;

  return (
    <ScreenShell
      eyebrow="Progres"
      title="Bukan cuma angka timbangan"
      description="Pantau perubahan berat, pinggang, langkah, air minum, dan kemenangan kecil yang lebih terasa di kehidupan sehari-hari."
      actions={<Badge className="bg-secondary text-secondary-foreground">7 hari terakhir</Badge>}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <RingProgress value={review?.adherenceScore ?? 58} label="Adherence score" helper="Gabungan log makan, break, air, dan latihan." />
        <RingProgress value={review?.progressScore ?? 60} label="Progress score" helper="Melihat tren, bukan satu hari." />
        <RingProgress value={review?.recoveryScore ?? 63} label="Recovery score" helper="Dipakai untuk progresi atau regresi." />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Berat & lingkar pinggang" description="Gunakan tren 7 hari, bukan satu pengukuran." />
          <div className="mt-4 h-72 min-w-0">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd2bf" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="berat" stroke="#b45309" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="pinggang" stroke="#3d7a56" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              renderChartPlaceholder()
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Langkah, break, dan air" description="Semua hal kecil yang menopang progres jangka panjang." />
          <div className="mt-4 h-72 min-w-0">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd2bf" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="langkah" fill="#d97706" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="break" fill="#3d7a56" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="air" fill="#2451c3" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              renderChartPlaceholder()
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.96fr_1.04fr]">
        <Card>
          <SectionTitle title="Energi harian" description="Kalau energi dan tidur turun, beban latihan sebaiknya ikut menyesuaikan." />
          <div className="mt-4 h-72 min-w-0">
            {isClient ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ddd2bf" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="energi" stroke="#1f2a24" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              renderChartPlaceholder()
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Weekly summary" description="Kartu ringkas yang terasa seperti coach review." />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.2rem] bg-muted/60 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Perubahan berat</p>
              <p className="display-font mt-2 text-2xl font-semibold">
                {review?.weightChange ?? 0} kg
              </p>
            </div>
            <div className="rounded-[1.2rem] bg-muted/60 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Perubahan pinggang</p>
              <p className="display-font mt-2 text-2xl font-semibold">
                {review?.waistChange ?? 0} cm
              </p>
            </div>
            <div className="rounded-[1.2rem] bg-muted/60 p-4 sm:col-span-2">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Komentar coach</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{review?.coachMessage}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <SectionTitle title="Kemenangan non-scale" description="Hal-hal yang sering justru paling terasa di tubuh." />
          <div className="mt-4 space-y-3">
            {nonScaleWins.length ? (
              nonScaleWins.map((win) => (
                <div key={win} className="rounded-[1.1rem] bg-secondary/55 p-4 text-sm text-secondary-foreground">
                  <div className="flex items-start gap-2">
                    <Trophy className="mt-0.5 h-4 w-4" />
                    <span>{win}</span>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="Belum ada kemenangan non-scale"
                description="Tambahkan catatan kecil seperti tidur lebih baik, jalan lebih ringan, atau baju terasa longgar."
              />
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Foto progres privat" description="Simpan foto mingguan secara privat lewat backend app, bukan link publik." />
          <div className="mt-4 space-y-4">
            {mediaFeedback ? (
              <StatusBanner
                tone={mediaFeedback.tone}
                title={mediaFeedback.title}
                description={mediaFeedback.description}
              />
            ) : null}
            <MediaFileButton
              kind="progress_photo"
              label="Upload foto progres"
              helper="Pakai foto dengan pencahayaan serupa agar perubahan mingguan lebih mudah dibandingkan."
              busy={photosUploading}
              onFileSelected={async (file) => {
                try {
                  await uploadProgressPhoto(file, {
                    metadata: {
                      source: "progress-screen",
                      capturedAt: new Date().toISOString(),
                    },
                  });
                  setMediaFeedback({
                    tone: "success",
                    title: "Foto progres tersimpan",
                    description: "Foto ini tetap privat dan bisa Anda akses lagi dari halaman progres.",
                  });
                } catch (error) {
                  setMediaFeedback({
                    tone: "warning",
                    title: "Foto belum berhasil diunggah",
                    description:
                      error instanceof Error
                        ? error.message
                        : "Coba lagi dengan file yang lebih ringan atau hubungi admin bila storage belum tersambung.",
                  });
                }
              }}
            />
            <MediaGallery
              title="Galeri progres"
              description="Cukup simpan beberapa foto yang paling konsisten. Tidak perlu banyak, yang penting mudah dibandingkan."
              assets={progressPhotos}
              isLoading={photosLoading}
              error={photosError}
              deletingId={deletingPhotoId}
              onDelete={async (assetId) => {
                try {
                  await removeProgressPhoto(assetId);
                  setMediaFeedback({
                    tone: "info",
                    title: "Foto progres dihapus",
                    description: "Metadata dan file privatnya sudah ditandai aman untuk tidak ditampilkan lagi.",
                  });
                } catch (error) {
                  setMediaFeedback({
                    tone: "warning",
                    title: "Foto belum bisa dihapus",
                    description:
                      error instanceof Error
                        ? error.message
                        : "Coba lagi sebentar.",
                  });
                }
              }}
              emptyTitle="Belum ada foto progres"
              emptyDescription="Mulai dari satu foto mingguan saja. Sering kali perubahan visual terasa lebih jujur daripada angka timbangan."
            />
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle title="Catatan refleksi" description="Slot kecil untuk fitur jurnal yang akan membantu review mingguan terasa lebih personal." />
        <div className="mt-4 rounded-[1.2rem] border border-dashed border-border p-4">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-primary" />
            <p className="font-semibold">Jurnal singkat setelah review</p>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Fitur ini belum penuh di MVP, tetapi tempatnya sudah disiapkan agar catatan energi, rasa percaya diri, dan sinyal tubuh bisa ikut terbaca coach.
          </p>
          <Button className="mt-4" variant="outline">
            Tulis catatan nanti
          </Button>
        </div>
      </Card>
    </ScreenShell>
  );
}
