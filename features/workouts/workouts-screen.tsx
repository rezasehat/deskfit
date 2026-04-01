"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Dumbbell,
  Gauge,
  House,
  RefreshCcw,
} from "lucide-react";
import { AuthRequiredState } from "@/components/auth/auth-required-state";
import { ScreenShell } from "@/components/layout/screen-shell";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ScreenSkeleton } from "@/components/ui/screen-skeleton";
import { SectionTitle } from "@/components/ui/section-title";
import { StatusBanner } from "@/components/ui/status-banner";
import { getTodayWorkoutPlan } from "@/lib/coach-engine";

const tabs = [
  { id: "hari-ini", label: "Hari ini" },
  { id: "program", label: "Program 12 minggu" },
  { id: "home", label: "Home" },
  { id: "gym", label: "Gym" },
  { id: "mobility", label: "Mobility" },
  { id: "recovery", label: "Recovery" },
] as const;

export function WorkoutsScreen() {
  const { activeProfile, exerciseLibrary, isReady, state, completeWorkout } = useAppStore();
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("hari-ini");
  const [effort, setEffort] = useState(6);
  const [painAfter, setPainAfter] = useState<"better" | "same" | "worse">("same");
  const [feedback, setFeedback] = useState<{
    tone: "success" | "warning" | "highlight";
    title: string;
    description: string;
  } | null>(null);

  const latestReview = useMemo(() => {
    if (!activeProfile) return null;
    return state.weeklyReviews.find((item) => item.userId === activeProfile.id) ?? null;
  }, [activeProfile, state.weeklyReviews]);

  if (!isReady) {
    return (
      <ScreenShell
        eyebrow="Latihan"
        title="Program gerak"
        description="Sedang memuat latihan dan progres mingguan Anda."
      >
        <ScreenSkeleton />
      </ScreenShell>
    );
  }

  if (!activeProfile) {
    return (
      <ScreenShell
        eyebrow="Latihan"
        title="Program gerak"
        description="Aktifkan profil dulu agar plan latihan bisa disesuaikan."
      >
        <AuthRequiredState />
      </ScreenShell>
    );
  }

  const workoutPlan = getTodayWorkoutPlan(activeProfile);
  const todayExercises = workoutPlan.exerciseIds
    .map((id) => exerciseLibrary.find((item) => item.id === id))
    .filter(Boolean);

  const homeExercises = exerciseLibrary.filter((item) => item.location === "home");
  const gymExercises = exerciseLibrary.filter((item) => item.location === "gym");
  const mobilityExercises = exerciseLibrary.filter((item) => item.category === "mobility");
  const recoveryExercises = exerciseLibrary.filter((item) => item.category === "recovery");

  const renderExerciseList = (exerciseIds: typeof todayExercises) => (
    <div className="grid gap-3">
      {exerciseIds.map((exercise) =>
        exercise ? (
          <div key={exercise.id} className="rounded-[1.2rem] border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{exercise.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {exercise.duration} • {exercise.sets} • {exercise.reps}
                </p>
              </div>
              <Badge>{exercise.location}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {exercise.obesitySafe ? <Badge className="bg-secondary text-secondary-foreground">Obesity-safe</Badge> : null}
              {exercise.kneeFriendly ? <Badge>Knee-friendly</Badge> : null}
              {exercise.backFriendly ? <Badge>Back-friendly</Badge> : null}
            </div>
            <div className="mt-3 space-y-2 text-sm text-muted-foreground">
              {exercise.instructions.map((instruction) => (
                <p key={instruction}>• {instruction}</p>
              ))}
            </div>
            <div className="mt-3 grid gap-2 text-xs text-muted-foreground md:grid-cols-2">
              <p>
                <span className="font-medium text-foreground">Regresi:</span> {exercise.regressionOption}
              </p>
              <p>
                <span className="font-medium text-foreground">Progresi:</span> {exercise.progressionOption}
              </p>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Placeholder GIF/video: slot siap dihubungkan ke media library berikutnya.
            </p>
          </div>
        ) : null,
      )}
    </div>
  );

  return (
    <ScreenShell
      eyebrow="Latihan"
      title="Program 12 minggu yang adaptif"
      description="Volume, intensitas, dan pilihan gerak menyesuaikan kesiapan, nyeri, dan recovery Anda."
      actions={<Badge className="bg-secondary text-secondary-foreground">{activeProfile.generatedPlan.workoutTrackLabel}</Badge>}
    >
      {feedback ? (
        <StatusBanner
          tone={feedback.tone}
          title={feedback.title}
          description={feedback.description}
        />
      ) : null}

      <Card className="overflow-x-auto">
        <div className="flex gap-2">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </Card>

      {activeTab === "hari-ini" ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_0.92fr]">
          <Card>
            <SectionTitle title={workoutPlan.title} description={`Estimasi ${workoutPlan.durationMin} menit`} />
            <div className="mt-4 space-y-3">
              {workoutPlan.notes.map((note) => (
                <div key={note} className="rounded-[1.1rem] bg-muted/60 p-3 text-sm text-muted-foreground">
                  {note}
                </div>
              ))}
            </div>
            <div className="mt-4">{renderExerciseList(todayExercises)}</div>
          </Card>

          <div className="space-y-4">
            {activeProfile.generatedPlan.warningMessage ? (
              <StatusBanner
                tone="warning"
                title="Guardrail keamanan"
                description={activeProfile.generatedPlan.warningMessage}
              />
            ) : null}

            <Card>
              <SectionTitle title="Selesaikan latihan" description="Beri rating supaya engine bisa adaptif." />
              <div className="mt-4">
                <p className="text-sm font-medium">Rasa capek setelah latihan</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from({ length: 6 }, (_, index) => index + 5).map((value) => (
                    <Button
                      key={value}
                      size="sm"
                      variant={effort === value ? "default" : "outline"}
                      onClick={() => setEffort(value)}
                    >
                      {value}/10
                    </Button>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium">Nyeri setelah latihan</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    ["better", "Lebih baik"],
                    ["same", "Sama"],
                    ["worse", "Memburuk"],
                  ].map(([value, label]) => (
                    <Button
                      key={value}
                      size="sm"
                      variant={painAfter === value ? "default" : "outline"}
                      onClick={() => setPainAfter(value as "better" | "same" | "worse")}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
              <Button
                className="mt-5 w-full"
                onClick={() => {
                  completeWorkout({
                    durationMin: workoutPlan.durationMin,
                    effort,
                    painAfter,
                    title: workoutPlan.title,
                    exerciseIds: workoutPlan.exerciseIds,
                  });
                  setFeedback(
                    painAfter === "worse"
                      ? {
                          tone: "warning",
                          title: "Latihan tercatat, intensitas akan ditinjau",
                          description: "Karena nyeri terasa memburuk, coach akan lebih berhati-hati untuk sesi berikutnya.",
                        }
                      : {
                          tone: "success",
                          title: "Latihan selesai dicatat",
                          description: "Bagus. Sinyal effort dan nyeri ini akan dipakai untuk mengatur progres minggu depan.",
                        },
                  );
                }}
              >
                <BadgeCheck className="h-4 w-4" />
                Tandai selesai
              </Button>
            </Card>

            <Card>
              <SectionTitle title="Recovery watch" description="Coach akan menurunkan intensitas bila perlu." />
              <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                <p>Recovery score: {latestReview?.recoveryScore ?? 65}/100</p>
                <p>Adherence score: {latestReview?.adherenceScore ?? 60}/100</p>
                <p>
                  {latestReview && latestReview.recoveryScore < 55
                    ? "Saran saat ini: pilih tempo lebih lambat, tetap low-impact, dan prioritaskan tidur."
                    : "Saran saat ini: Anda boleh lanjut di level ini sambil menjaga teknik dan napas."}
                </p>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {activeTab === "program" ? (
        <Card>
          <SectionTitle title="12-week roadmap" description="Fase akan ditahan atau diregresikan jika tubuh belum siap." />
          <div className="mt-4 grid gap-3">
            {activeProfile.generatedPlan.weekPreview.map((week) => (
              <div key={week.week} className="rounded-[1.2rem] bg-muted/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Minggu {week.week}</p>
                    <p className="text-sm text-muted-foreground">{week.phase}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{week.workoutSessions} sesi</Badge>
                    <Badge className="bg-secondary text-secondary-foreground">{week.estimatedWorkoutMinutes}</Badge>
                    <Badge>{week.status}</Badge>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-muted-foreground md:grid-cols-2">
                  <p><span className="font-medium text-foreground">Gerak:</span> {week.movementTarget}</p>
                  <p><span className="font-medium text-foreground">Fokus nutrisi:</span> {week.nutritionFocus.join(", ")}</p>
                </div>
                {week.caution ? <p className="mt-3 text-sm text-warning">{week.caution}</p> : null}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {activeTab === "home" ? (
        <Card>
          <SectionTitle title="Home library" description="Latihan tanpa alat atau alat minimal." />
          <div className="mt-4">{renderExerciseList(homeExercises)}</div>
        </Card>
      ) : null}

      {activeTab === "gym" ? (
        <Card>
          <SectionTitle title="Gym starter" description="Pemula gym dimulai dari mesin sebelum bebas." />
          <div className="mt-4">
            {gymExercises.length ? renderExerciseList(gymExercises) : <EmptyState title="Belum ada library gym" description="Tambahkan alat gym di profil untuk melihat rekomendasi lebih relevan." />}
          </div>
        </Card>
      ) : null}

      {activeTab === "mobility" ? (
        <Card>
          <SectionTitle title="Mobility" description="Untuk leher, punggung, pinggul, dan jeda dari duduk." />
          <div className="mt-4">{renderExerciseList(mobilityExercises)}</div>
        </Card>
      ) : null}

      {activeTab === "recovery" ? (
        <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
          <Card>
            <SectionTitle title="Recovery summary" description="Lihat sinyal tubuh sebelum menambah beban." />
            <div className="mt-4 space-y-3">
              <div className="rounded-[1.1rem] bg-muted/60 p-4">
                <div className="flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-primary" />
                  <p className="font-semibold">Recovery score</p>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {latestReview?.recoveryScore ?? 65}/100. Nilai ini dipengaruhi oleh tidur, energi, effort, dan sinyal nyeri.
                </p>
              </div>
              <div className="rounded-[1.1rem] bg-secondary/50 p-4 text-sm text-secondary-foreground">
                Bila tidur turun dan energi rendah, engine akan menahan progres minggu berikutnya.
              </div>
              <div className="rounded-[1.1rem] bg-accent/70 p-4 text-sm text-accent-foreground">
                Jika nyeri memburuk, switch ke low-impact atau chair-based bukan kemunduran, tapi strategi yang lebih cerdas.
              </div>
            </div>
          </Card>
          <Card>
            <SectionTitle title="Recovery drills" description="Latihan ringan untuk pendinginan dan hari lelah." />
            <div className="mt-4">{renderExerciseList(recoveryExercises)}</div>
          </Card>
        </div>
      ) : null}

      <Card>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-[1.1rem] bg-muted/60 p-4">
            <div className="flex items-center gap-2">
              <House className="h-4 w-4 text-primary" />
              <p className="font-semibold">Modifikasi home</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Gunakan kursi, dinding, dan jeda napas lebih panjang jika lutut atau punggung sensitif.
            </p>
          </div>
          <div className="rounded-[1.1rem] bg-muted/60 p-4">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-primary" />
              <p className="font-semibold">Modifikasi gym</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Mulai dari mesin dan beban ringan, sisakan repetisi cadangan agar teknik tetap rapi.
            </p>
          </div>
          <div className="rounded-[1.1rem] bg-muted/60 p-4">
            <div className="flex items-center gap-2">
              <RefreshCcw className="h-4 w-4 text-primary" />
              <p className="font-semibold">Office micro-workout</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Dua ronde 5 menit tetap berguna untuk memecah duduk panjang dan menjaga tubuh tetap aktif.
            </p>
          </div>
        </div>
      </Card>
    </ScreenShell>
  );
}
