"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { AuthRequiredState } from "@/components/auth/auth-required-state";
import { ScreenShell } from "@/components/layout/screen-shell";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RingProgress } from "@/components/ui/ring-progress";
import { ScreenSkeleton } from "@/components/ui/screen-skeleton";
import { SectionTitle } from "@/components/ui/section-title";
import { StatusBanner } from "@/components/ui/status-banner";

const recommendationLabels = {
  "stay-the-course": "Tetap lanjutkan ritme sekarang",
  "reduce-intensity": "Turunkan intensitas sementara",
  "increase-walking": "Tambah jalan ringan harian",
  "increase-protein-focus": "Rapikan fokus protein",
  "switch-lower-impact": "Pindah ke opsi low impact",
  "unlock-next-progression": "Boleh buka level berikutnya",
};

export function WeeklyReviewScreen() {
  const { activeProfile, isReady, state } = useAppStore();

  if (!isReady) {
    return (
      <ScreenShell
        eyebrow="Weekly Review"
        title="Coach review"
        description="Sedang menyusun ringkasan mingguan Anda."
      >
        <ScreenSkeleton />
      </ScreenShell>
    );
  }

  if (!activeProfile) {
    return (
      <ScreenShell
        eyebrow="Weekly Review"
        title="Coach review"
        description="Aktifkan profil agar review mingguan bisa dihitung."
      >
        <AuthRequiredState />
      </ScreenShell>
    );
  }

  const review = state.weeklyReviews.find((item) => item.userId === activeProfile.id);

  if (!review) {
    return (
      <ScreenShell
        eyebrow="Weekly Review"
        title="Belum ada review mingguan"
        description="Teruskan log makan, latihan, dan progres selama beberapa hari untuk membuka review pertama."
      >
        <Card className="text-sm text-muted-foreground">
          Review akan otomatis dibuat setelah cukup data terkumpul.
        </Card>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      eyebrow="Weekly Review"
      title="Review seperti coach pribadi"
      description="Meringkas apa yang sudah bergerak baik dan apa yang perlu diturunkan agar tetap aman."
      actions={<Badge className="bg-secondary text-secondary-foreground">{review.startDate} - {review.endDate}</Badge>}
    >
      <StatusBanner
        tone={review.nextWeekStatus === "build" ? "success" : review.nextWeekStatus === "regress" ? "warning" : "highlight"}
        title={
          review.nextWeekStatus === "build"
            ? "Plan minggu depan naik tipis"
            : review.nextWeekStatus === "regress"
              ? "Plan minggu depan diturunkan dulu"
              : "Plan minggu depan dipertahankan dulu"
        }
        description={review.nextWeekFocus}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <RingProgress value={review.adherenceScore} label="Konsistensi" helper="Campuran log makan, break, air, dan latihan." />
        <RingProgress value={review.progressScore} label="Progres" helper="Melihat tren keseluruhan, bukan satu angka." />
        <RingProgress value={review.recoveryScore} label="Recovery" helper="Menilai apakah tubuh siap lanjut." />
      </div>

      <Card>
        <SectionTitle title="Coach summary" description="Bahasa sederhana, tanpa menghakimi." />
        <div className="mt-4 rounded-[1.4rem] bg-muted/60 p-5">
          <p className="display-font text-2xl font-semibold">{activeProfile.name}, minggu ini arah Anda sudah jelas.</p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{review.coachMessage}</p>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <SectionTitle title="Sinyal utama" description="Yang berubah minggu ini." />
          <div className="mt-4 grid gap-3">
            <div className="rounded-[1.1rem] bg-secondary/55 p-4 text-secondary-foreground">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <p className="font-semibold">Perubahan berat</p>
              </div>
              <p className="mt-2 text-sm">{review.weightChange} kg</p>
            </div>
            <div className="rounded-[1.1rem] bg-secondary/55 p-4 text-secondary-foreground">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <p className="font-semibold">Perubahan pinggang</p>
              </div>
              <p className="mt-2 text-sm">{review.waistChange} cm</p>
            </div>
            <div className="rounded-[1.1rem] bg-accent/70 p-4 text-accent-foreground">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                <p className="font-semibold">Interpretasi aman</p>
              </div>
              <p className="mt-2 text-sm">
                Jika energi turun atau nyeri naik, kita prioritaskan badan Anda dulu, bukan ego progres.
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Kenapa plan berubah" description="Bukan keputusan acak. Coach membaca sinyal ini dari minggu Anda." />
          <div className="mt-4 grid gap-3">
            {review.changeReasons.map((reason) => (
              <div key={reason} className="rounded-[1.1rem] bg-muted/60 p-4 text-sm leading-6 text-muted-foreground">
                {reason}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <SectionTitle title="Output engine minggu ini" description="Aksi berikutnya yang disarankan." />
          <div className="mt-4 grid gap-3">
            {review.recommendations.map((recommendation) => (
              <div key={recommendation} className="rounded-[1.1rem] border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold">{recommendationLabels[recommendation]}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {recommendation === "unlock-next-progression"
                        ? "Anda boleh naik perlahan di durasi, repetisi, atau frekuensi sesuai track saat ini."
                        : recommendation === "increase-protein-focus"
                          ? "Tambah sumber protein praktis di sarapan atau snack lembur agar recovery lebih terbantu."
                          : recommendation === "switch-lower-impact"
                            ? "Kembali ke gerakan yang lebih ramah sendi sambil memulihkan konsistensi."
                            : recommendation === "reduce-intensity"
                              ? "Kurangi volume satu tingkat minggu ini dan lihat apakah tidur serta energi membaik."
                              : recommendation === "increase-walking"
                                ? "Tambahkan 5-10 menit jalan santai setelah makan atau saat jeda kerja."
                                : "Pertahankan struktur dasar yang sudah berjalan dan hindari perubahan terlalu besar sekaligus."}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Sinyal yang paling dibaca coach" description="Ringkasan cepat dari data minggu ini." />
          <div className="mt-4 grid gap-3">
            {review.signalSummary.map((signal) => (
              <div key={signal} className="rounded-[1.1rem] bg-secondary/45 p-4 text-sm text-secondary-foreground">
                {signal}
              </div>
            ))}
            <div className="rounded-[1.1rem] bg-muted/60 p-4 text-sm leading-6 text-muted-foreground">
              Kalau Anda merasa app terlalu hati-hati, biasanya itu karena recovery, nyeri, atau konsistensi memberi sinyal bahwa tubuh butuh fondasi lebih dulu.
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="display-font text-xl font-semibold">Next step</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Buka halaman latihan untuk melihat bagaimana penyesuaian ini diterjemahkan ke minggu berikutnya.
            </p>
          </div>
          <Button asChild>
            <Link href="/latihan">
              Lihat progres minggu berikutnya
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </Card>
    </ScreenShell>
  );
}
