"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clock3,
  Droplets,
  Footprints,
  Flame,
  HeartHandshake,
  Moon,
  Salad,
  SmilePlus,
  Sparkles,
  TimerReset,
} from "lucide-react";
import { AuthRequiredState } from "@/components/auth/auth-required-state";
import { ScreenShell } from "@/components/layout/screen-shell";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { RingProgress } from "@/components/ui/ring-progress";
import { ScreenSkeleton } from "@/components/ui/screen-skeleton";
import { SectionTitle } from "@/components/ui/section-title";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBanner } from "@/components/ui/status-banner";
import { getTodayWorkoutPlan } from "@/lib/coach-engine";
import { getCountdownText, getTodayKey } from "@/lib/utils";

const fastingWindows = {
  none: null,
  "12:12": ["07:00", "19:00"],
  "14:10": ["09:00", "19:00"],
  "16:8": ["10:00", "18:00"],
} as const;

export function DashboardScreen() {
  const router = useRouter();
  const { activeProfile, state, addHydration, isReady, logMovementBreak, saveDailyCheckIn } =
    useAppStore();
  const [feedback, setFeedback] = useState<{
    tone: "success" | "highlight" | "info";
    title: string;
    description: string;
  } | null>(null);

  const today = getTodayKey();

  const summary = useMemo(() => {
    if (!activeProfile) return null;

    const meals = state.mealLogs.filter((item) => item.userId === activeProfile.id && item.date === today);
    const progress =
      state.progressEntries.find((item) => item.userId === activeProfile.id && item.date === today) ??
      state.progressEntries.filter((item) => item.userId === activeProfile.id).slice(-1)[0];
    const totals = meals.reduce(
      (acc, item) => ({
        kcal: acc.kcal + item.totalKcal,
        protein: acc.protein + item.totalProtein,
        fiber: acc.fiber + item.totalFiber,
      }),
      { kcal: 0, protein: 0, fiber: 0 },
    );
    const workout = getTodayWorkoutPlan(activeProfile);
    return {
      totals,
      progress,
      workout,
      caloriePercent:
        (totals.kcal / activeProfile.generatedPlan.calorieTargetRange[1]) * 100,
      proteinPercent:
        (totals.protein / activeProfile.generatedPlan.proteinTargetRange[0]) * 100,
      waterPercent: ((progress?.waterMl ?? 0) / activeProfile.generatedPlan.hydrationTargetMl) * 100,
      stepsPercent: ((progress?.steps ?? 0) / activeProfile.generatedPlan.dailyStepTarget) * 100,
    };
  }, [activeProfile, state.mealLogs, state.progressEntries, today]);

  if (!isReady) {
    return (
      <ScreenShell
        eyebrow="DeskFit Coach"
        title="Beranda"
        description="Sedang memuat ringkasan harian Anda."
      >
        <ScreenSkeleton />
      </ScreenShell>
    );
  }

  if (!activeProfile || !summary) {
    return (
      <ScreenShell
        eyebrow="DeskFit Coach"
        title="Beranda"
        description="Buka demo atau onboarding terlebih dahulu untuk melihat dashboard personal."
      >
        <AuthRequiredState />
      </ScreenShell>
    );
  }

  const fastingWindow = fastingWindows[activeProfile.generatedPlan.fastingSuggestedProtocol];

  return (
    <ScreenShell
      eyebrow={`Halo, ${activeProfile.name}`}
      title="Hari ini dalam 10 detik"
      description="Tidak perlu sempurna. Fokus pada satu langkah kecil berikutnya."
      actions={<Badge className="bg-secondary text-secondary-foreground">Mode {state.mode}</Badge>}
    >
      {feedback ? (
        <StatusBanner
          tone={feedback.tone}
          title={feedback.title}
          description={feedback.description}
        />
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Badge className="mb-3 bg-accent text-accent-foreground">Prioritas hari ini</Badge>
            <h2 className="display-font text-2xl font-semibold">
              {activeProfile.generatedPlan.saferTrack
                ? "Mulai pelan, jaga aman, dan kumpulkan ritme."
                : "Ritme Anda siap dirapikan sedikit demi sedikit."}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {activeProfile.generatedPlan.userTrack}
            </p>
            <p className="mt-3 text-sm font-medium text-foreground">
              Langkah paling berguna sekarang:{" "}
              {(summary.progress?.waterMl ?? 0) <
              activeProfile.generatedPlan.hydrationTargetMl * 0.5
                ? "tambahkan 1 gelas air dan 1 break duduk."
                : summary.totals.protein < activeProfile.generatedPlan.proteinTargetRange[0] * 0.6
                  ? "rapikan satu makan dengan protein yang lebih jelas."
                  : "selesaikan sesi gerak singkat hari ini."}
            </p>
          </div>
          <div className="surface-card rounded-[1.4rem] px-4 py-3 text-right text-secondary-foreground">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">TDEE estimasi</p>
            <p className="display-font mt-1 text-2xl font-semibold text-foreground">
              {activeProfile.generatedPlan.estimatedTdee}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Dipakai sebagai acuan ringan, bukan angka mutlak.</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Kalori"
          value={`${summary.totals.kcal} kkal`}
          helper={
            summary.totals.kcal === 0
              ? "Belum tercatat. Mulai dari makan utama yang paling mudah."
              : `Masih dalam rentang target ${activeProfile.generatedPlan.calorieTargetRange[0]}-${activeProfile.generatedPlan.calorieTargetRange[1]}.`
          }
          progress={summary.caloriePercent}
          action={
            <Button variant="ghost" size="sm" className="w-full justify-center" onClick={() => router.push("/makan")}>
              Catat makan berikutnya
            </Button>
          }
        />
        <StatCard
          label="Protein"
          value={`${Math.round(summary.totals.protein)} g`}
          helper={
            summary.totals.protein < activeProfile.generatedPlan.proteinTargetRange[0]
              ? `Masih perlu sekitar ${Math.max(0, Math.round(activeProfile.generatedPlan.proteinTargetRange[0] - summary.totals.protein))} g lagi.`
              : "Sudah cukup rapi untuk menopang recovery."
          }
          progress={summary.proteinPercent}
          action={
            <Button variant="ghost" size="sm" className="w-full justify-center" onClick={() => router.push("/makan")}>
              Cari swap protein
            </Button>
          }
        />
        <StatCard
          label="Air"
          value={`${summary.progress?.waterMl ?? 0} ml`}
          helper={`Target ${activeProfile.generatedPlan.hydrationTargetMl} ml hari ini.`}
          progress={summary.waterPercent}
          action={
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-center"
              onClick={() => {
                addHydration(250);
                setFeedback({
                  tone: "success",
                  title: "Air minum ditambah",
                  description: "Bagus. Satu gelas kecil sudah tercatat ke progres hari ini.",
                });
              }}
            >
              Tambah 250 ml
            </Button>
          }
        />
        <StatCard
          label="Gerak"
          value={`${summary.progress?.steps ?? 0}`}
          helper={`Target langkah ${activeProfile.generatedPlan.dailyStepTarget.toLocaleString("id-ID")}.`}
          progress={summary.stepsPercent}
          action={
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-center"
              onClick={() => {
                logMovementBreak(1);
                setFeedback({
                  tone: "highlight",
                  title: "Break gerak dicatat",
                  description: "Satu jeda aktif kecil sudah cukup untuk mengurangi duduk terlalu lama.",
                });
              }}
            >
              Catat 1 break
            </Button>
          }
        />
      </div>

      <Card>
        <SectionTitle
          title="Fokus hari ini"
          description="Lihat progres paling penting tanpa perlu membuka banyak layar."
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <RingProgress value={Math.round(summary.caloriePercent)} label="Kalori hari ini" helper="Estimasi, bukan angka mutlak." />
          <RingProgress value={Math.round(summary.proteinPercent)} label="Protein hari ini" helper="Semakin rapi, recovery makin terbantu." />
          <RingProgress value={Math.round(summary.waterPercent)} label="Hidrasi" helper="Tambah 1 gelas bila masih di bawah target." />
          <RingProgress value={Math.round(summary.stepsPercent)} label="Gerak harian" helper={`Break tiap ${activeProfile.generatedPlan.sedentaryBreakEveryMinutes} menit`} />
        </div>
      </Card>

      <Card>
        <SectionTitle title="Tindakan cepat" description="Pilih yang paling relevan untuk tubuh Anda sekarang." />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="outline" className="justify-start" onClick={() => router.push("/makan")}>
            <Salad className="h-4 w-4" />
            Catat makan
          </Button>
          <Button variant="outline" className="justify-start" onClick={() => router.push("/latihan")}>
            <Sparkles className="h-4 w-4" />
            Mulai latihan
          </Button>
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => {
              logMovementBreak(1);
              setFeedback({
                tone: "highlight",
                title: "Jeda duduk tersimpan",
                description: "Bagus. Break singkat seperti ini membantu stamina dan kekakuan tubuh.",
              });
            }}
          >
            <Footprints className="h-4 w-4" />
            Jalan 5 menit
          </Button>
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => {
              addHydration(250);
              setFeedback({
                tone: "success",
                title: "Hidrasi naik sedikit",
                description: "Tambahan kecil seperti ini biasanya paling mudah dipertahankan sepanjang minggu.",
              });
            }}
          >
            <Droplets className="h-4 w-4" />
            Minum air
          </Button>
          <Button variant="ghost" className="justify-start" onClick={() => router.push("/weekly-review")}>
            <HeartHandshake className="h-4 w-4" />
            Review mingguan
          </Button>
          <Button
            variant="ghost"
            className="justify-start"
            onClick={() => {
              saveDailyCheckIn({ mood: "Lumayan fokus", energy: 4 });
              setFeedback({
                tone: "info",
                title: "Check-in energi tersimpan",
                description: "Input ini dipakai coach untuk menilai apakah minggu depan perlu build, hold, atau turun intensitas.",
              });
            }}
          >
            <SmilePlus className="h-4 w-4" />
            Check energi
          </Button>
        </div>
      </Card>

      <Card className="grid gap-4 md:grid-cols-[1.05fr_0.95fr]">
        <div>
          <SectionTitle title="Latihan hari ini" description="Durasi singkat tetap valid." />
          <div className="surface-card mt-4 rounded-[1.4rem] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{summary.workout.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Estimasi {summary.workout.durationMin} menit • {activeProfile.generatedPlan.workoutTrackLabel}
                </p>
              </div>
              <Badge>{summary.workout.exerciseIds.length} gerakan</Badge>
            </div>
            <div className="mt-4 space-y-2">
              {summary.workout.notes.map((note) => (
                <p key={note} className="text-sm text-muted-foreground">
                  • {note}
                </p>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => router.push("/latihan")}>Buka detail latihan</Button>
              <Button variant="ghost" onClick={() => router.push("/weekly-review")}>
                Kenapa ini dipilih?
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface-card rounded-[1.4rem] p-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-warning" />
              <p className="font-semibold">Puasa</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {activeProfile.generatedPlan.fastingStatus === "discouraged"
                ? "Tidak diprioritaskan saat ini. Lebih penting ritme makan teratur."
                : fastingWindow
                  ? getCountdownText(fastingWindow[0], fastingWindow[1])
                  : "Modul puasa tetap opsional."}
            </p>
          </div>

          <div className="surface-card rounded-[1.4rem] p-4">
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-primary" />
              <p className="font-semibold">Waktu duduk & break</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Anda duduk sekitar {activeProfile.sittingHours} jam. Target hari ini adalah{" "}
              {summary.progress?.sedentaryBreaksCompleted ?? 0} dari 6-8 break singkat.
            </p>
            <ProgressBar className="mt-3" value={((summary.progress?.sedentaryBreaksCompleted ?? 0) / 8) * 100} />
            <Button
              variant="ghost"
              size="sm"
              className="mt-3"
              onClick={() => {
                logMovementBreak(1);
                setFeedback({
                  tone: "highlight",
                  title: "Break tambahan dicatat",
                  description: `Target Anda memang lebih rapat karena duduk sekitar ${activeProfile.sittingHours} jam per hari.`,
                });
              }}
            >
              <TimerReset className="h-4 w-4" />
              Catat break sekarang
            </Button>
          </div>

          <div className="surface-card rounded-[1.4rem] p-4">
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4 text-secondary-foreground" />
              <p className="font-semibold">Mood & energi</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Energi terakhir: {summary.progress?.energy ?? 3}/5. Tidur: {summary.progress?.sleepQuality ?? 3}/5.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Butuh gerak", "Lumayan fokus", "Agak lelah", "Semangat"].map((label) => (
                <Button
                  key={label}
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    saveDailyCheckIn({
                      mood: label,
                      energy: label === "Semangat" ? 5 : label === "Lumayan fokus" ? 4 : 3,
                    })
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle title="Catatan coach" description="Pendek, suportif, dan tetap jelas." />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            "Kalau hari ini padat, cukup selamatkan 1 break duduk dan 1 pilihan makan yang lebih rapi.",
            "Progress Anda dinilai dari pinggang, stamina, langkah, air minum, dan latihan, bukan timbangan saja.",
            "Sesi 10 menit tetap dihitung. Yang penting tubuh mendapat sinyal gerak yang konsisten.",
          ].map((copy) => (
            <div key={copy} className="rounded-[1.25rem] bg-muted/60 p-4 text-sm leading-6 text-muted-foreground">
              {copy}
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Button asChild variant="ghost">
            <Link href="/weekly-review">Baca review coach minggu ini</Link>
          </Button>
        </div>
      </Card>
    </ScreenShell>
  );
}
