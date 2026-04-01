"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
} from "lucide-react";
import { equipmentOptions, fastingOptions, goalOptions, reminderWindows, workTypeOptions, eatingContextOptions, eatingChallengeOptions, dietaryStyleOptions } from "@/data/options";
import { generatePlan } from "@/lib/coach-engine";
import { createBlankOnboardingDraft } from "@/lib/defaults";
import { AppLoadingScreen } from "@/components/layout/app-loading-screen";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Select } from "@/components/ui/select";
import { StatusBanner } from "@/components/ui/status-banner";
import { Switch } from "@/components/ui/switch";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { hoursBetween } from "@/lib/utils";
import type { OnboardingDraft } from "@/types";

const steps = [
  "Profil dasar",
  "Tujuan utama",
  "Pola kerja",
  "Skrining kesehatan",
  "Kesiapan latihan",
  "Alat dan lingkungan",
  "Pola makan",
  "Preferensi puasa",
  "Pengingat",
  "Ringkasan plan",
];

const stepHints = [
  "Isi dasar dulu. Coach akan pakai data ini untuk estimasi yang konservatif, bukan agresif.",
  "Pilih satu tujuan utama agar saran minggu awal terasa lebih fokus.",
  "Jam duduk, stres, dan jam tidur sangat memengaruhi ritme gerak dan recovery Anda.",
  "Kalau ada red flag, app otomatis mengarahkan ke jalur yang lebih aman.",
  "Tidak harus sudah fit. Cukup jujur tentang kemampuan dasar hari ini.",
  "Semakin realistis akses alat Anda, semakin pas program yang dibuat.",
  "Kami prioritaskan pola makan yang bisa dijalani di rumah, kantor, dan saat lembur.",
  "Puasa tetap opsional. Ritme makan yang stabil lebih penting untuk kebanyakan pemula.",
  "Reminder bisa sederhana. Tujuannya membantu, bukan membuat tertekan.",
  "Ringkasan ini adalah titik awal, bukan kontrak kaku. Plan bisa menyesuaikan seiring progres.",
];

function mergeDraft(current: OnboardingDraft, partial: Partial<OnboardingDraft>): OnboardingDraft {
  return {
    ...current,
    ...partial,
    healthFlags: {
      ...current.healthFlags,
      ...partial.healthFlags,
    },
    readiness: {
      ...current.readiness,
      ...partial.readiness,
    },
    eatingPattern: {
      ...current.eatingPattern,
      ...partial.eatingPattern,
    },
    reminders: {
      ...current.reminders,
      ...partial.reminders,
      preferredBlocks:
        partial.reminders?.preferredBlocks ?? current.reminders.preferredBlocks,
    },
    equipment: partial.equipment ?? current.equipment,
  };
}

function hasRedFlags(draft: OnboardingDraft) {
  return (
    draft.healthFlags.chestPain ||
    draft.healthFlags.dizzinessOrFainting ||
    draft.healthFlags.shortnessOfBreath ||
    draft.healthFlags.doctorRestriction
  );
}

export function OnboardingFlow() {
  const router = useRouter();
  const { activeProfile, state, saveOnboardingDraft, completeOnboarding, isReady } = useAppStore();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<OnboardingDraft>(
    state.onboardingDraft ?? activeProfile ?? createBlankOnboardingDraft(),
  );

  const generatedPlan = useMemo(() => generatePlan(draft), [draft]);
  const redFlags = hasRedFlags(draft);

  if (!isReady) {
    return <AppLoadingScreen message="DeskFit Coach sedang menyiapkan onboarding yang terakhir Anda buka." />;
  }

  const updateDraft = (partial: Partial<OnboardingDraft>) => {
    setDraft((current) => {
      const next = mergeDraft(current, partial);
      saveOnboardingDraft(next);
      return next;
    });
  };

  const toggleArrayItem = (
    values: string[],
    value: string,
    path: "equipment" | "contexts" | "challenges" | "blocks",
  ) => {
    const nextValues = values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];

    if (path === "equipment") {
      updateDraft({ equipment: nextValues as OnboardingDraft["equipment"] });
      return;
    }

    if (path === "blocks") {
      updateDraft({
        reminders: { ...draft.reminders, preferredBlocks: nextValues as OnboardingDraft["reminders"]["preferredBlocks"] },
      });
      return;
    }

    if (path === "contexts") {
      updateDraft({
        eatingPattern: {
          ...draft.eatingPattern,
          contexts: nextValues,
        },
      });
      return;
    }

    updateDraft({
      eatingPattern: {
        ...draft.eatingPattern,
        challenges: nextValues,
      },
    });
  };

  const validateStep = () => {
    if (step === 0) {
      if (!draft.name || draft.age < 15 || draft.heightCm < 120 || draft.weightKg < 35) {
        return "Lengkapi nama, usia, tinggi, dan berat badan dengan nilai yang masuk akal.";
      }
      if (draft.age > 80 || draft.heightCm > 230 || draft.weightKg > 260) {
        return "Periksa lagi datanya ya. Ada angka yang terlihat di luar rentang umum.";
      }
    }

    if (step === 2) {
      const sleepHours = hoursBetween(draft.sleepTime, draft.wakeTime);
      if (!draft.workType || !draft.wakeTime || !draft.sleepTime || !draft.reminders.preferredBlocks.length) {
        return "Pilih pola kerja, jam bangun/tidur, dan minimal satu blok pengingat.";
      }
      if (draft.sittingHours < 4 || draft.sittingHours > 16) {
        return "Jam duduk per hari sebaiknya diisi antara 4 sampai 16 jam.";
      }
      if (sleepHours < 4.5 || sleepHours > 11) {
        return "Jam tidur dan bangun terlihat kurang pas. Coba cek lagi supaya coach bisa menilai recovery dengan lebih tepat.";
      }
    }

    if (step === 5 && !draft.equipment.length) {
      return "Pilih minimal satu kondisi alat atau lingkungan latihan.";
    }

    if (step === 6 && !draft.eatingPattern.contexts.length) {
      return "Pilih minimal satu konteks makan yang paling sering terjadi.";
    }

    if (
      step === 7 &&
      draft.fastingPreference === "16:8" &&
      (redFlags || draft.healthFlags.diabetes || draft.stressLevel >= 4 || draft.readiness.exerciseExperience === "never")
    ) {
      return "Untuk kondisi saat ini, 16:8 belum kami sarankan. Mulai dari tidak puasa atau 12:12 dulu.";
    }

    return "";
  };

  const nextStep = () => {
    const nextError = validateStep();
    setError(nextError);
    if (nextError) return;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const previousStep = () => {
    setError("");
    setStep((current) => Math.max(current - 1, 0));
  };

  const handleFinish = () => {
    void completeOnboarding(draft).then(() => {
      router.push("/beranda");
    });
  };

  return (
    <main className="app-gradient min-h-screen px-4 py-5">
      <div className="container-app mx-auto max-w-3xl space-y-4 pb-8">
        <Card className="sticky top-4 z-20">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Badge className="mb-3 bg-accent text-accent-foreground">
                Langkah {step + 1} dari {steps.length}
              </Badge>
              <h1 className="display-font text-2xl font-semibold">{steps[step]}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Simpan progres otomatis di perangkat. Anda bisa lanjutkan kapan saja.
              </p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{Math.round(((step + 1) / steps.length) * 100)}%</p>
              <p className="text-xs text-muted-foreground">Plan sedang dipersonalisasi</p>
            </div>
          </div>
          <ProgressBar className="mt-4" value={((step + 1) / steps.length) * 100} />
        </Card>

        <StatusBanner
          tone="highlight"
          title="Coach note"
          description={stepHints[step]}
        />

        {error ? (
          <StatusBanner tone="warning" title="Masih ada yang perlu dicek" description={error} />
        ) : null}

        {step === 0 ? (
          <Card className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Label htmlFor="name">Nama</Label>
              <Input id="name" value={draft.name} onChange={(event) => updateDraft({ name: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="age">Usia</Label>
              <Input id="age" type="number" value={draft.age} onChange={(event) => updateDraft({ age: Number(event.target.value) })} />
            </div>
            <div>
              <Label htmlFor="sex">Jenis kelamin</Label>
              <Select id="sex" value={draft.sex} onChange={(event) => updateDraft({ sex: event.target.value as OnboardingDraft["sex"] })}>
                <option value="pria">Pria</option>
                <option value="wanita">Wanita</option>
                <option value="lainnya">Lainnya</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="height">Tinggi badan (cm)</Label>
              <Input id="height" type="number" value={draft.heightCm} onChange={(event) => updateDraft({ heightCm: Number(event.target.value) })} />
            </div>
            <div>
              <Label htmlFor="weight">Berat badan (kg)</Label>
              <Input id="weight" type="number" value={draft.weightKg} onChange={(event) => updateDraft({ weightKg: Number(event.target.value) })} />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="waist">Lingkar pinggang (opsional)</Label>
              <Input id="waist" type="number" value={draft.waistCm ?? ""} onChange={(event) => updateDraft({ waistCm: Number(event.target.value) || undefined })} />
            </div>
          </Card>
        ) : null}

        {step === 1 ? (
          <Card>
            <p className="mb-4 text-sm text-muted-foreground">
              Pilih tujuan yang paling terasa penting saat ini. Ini membantu coach menata prioritas minggu awal.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {goalOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateDraft({ goal: option.value })}
                  className={`rounded-[1.25rem] border p-4 text-left ${draft.goal === option.value ? "border-primary bg-primary/8" : "border-border bg-card"}`}
                >
                  <p className="font-semibold">{option.label}</p>
                </button>
              ))}
            </div>
          </Card>
        ) : null}

        {step === 2 ? (
          <Card className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="sittingHours">Jam duduk per hari</Label>
              <Input id="sittingHours" type="number" value={draft.sittingHours} onChange={(event) => updateDraft({ sittingHours: Number(event.target.value) })} />
            </div>
            <div>
              <Label htmlFor="workType">Tipe kerja</Label>
              <Select id="workType" value={draft.workType} onChange={(event) => updateDraft({ workType: event.target.value as OnboardingDraft["workType"] })}>
                {workTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="wakeTime">Jam bangun</Label>
              <Input id="wakeTime" type="time" value={draft.wakeTime} onChange={(event) => updateDraft({ wakeTime: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="sleepTime">Jam tidur</Label>
              <Input id="sleepTime" type="time" value={draft.sleepTime} onChange={(event) => updateDraft({ sleepTime: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="stressLevel">Level stres (1-5)</Label>
              <Input id="stressLevel" type="number" min={1} max={5} value={draft.stressLevel} onChange={(event) => updateDraft({ stressLevel: Number(event.target.value) })} />
            </div>
            <div>
              <Label htmlFor="stepsAverage">Rata-rata langkah harian (opsional)</Label>
              <Input id="stepsAverage" type="number" value={draft.stepsAverage ?? ""} onChange={(event) => updateDraft({ stepsAverage: Number(event.target.value) || undefined })} />
            </div>
            <div className="md:col-span-2">
              <Label>Blok waktu pengingat favorit</Label>
              <div className="flex flex-wrap gap-2">
                {reminderWindows.map((windowOption) => (
                  <ToggleChip
                    key={windowOption.value}
                    active={draft.reminders.preferredBlocks.includes(windowOption.value)}
                    label={windowOption.label}
                    onClick={() =>
                      toggleArrayItem(
                        draft.reminders.preferredBlocks,
                        windowOption.value,
                        "blocks",
                      )
                    }
                  />
                ))}
              </div>
            </div>
          </Card>
        ) : null}

        {step === 3 ? (
          <Card className="space-y-5">
            <div className="flex items-center gap-3 rounded-[1.25rem] bg-accent/50 p-4">
              <HeartPulse className="h-5 w-5 text-accent-foreground" />
              <p className="text-sm text-accent-foreground">
                App ini bukan alat diagnosis. Jawaban di bawah dipakai untuk membuat jalur gerak yang lebih aman.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["kneePain", "Nyeri lutut"],
                ["backPain", "Nyeri punggung"],
                ["hypertension", "Hipertensi"],
                ["diabetes", "Diabetes"],
                ["heartHistory", "Riwayat terkait jantung"],
                ["shortnessOfBreath", "Sesak saat aktivitas ringan"],
                ["chestPain", "Nyeri dada"],
                ["dizzinessOrFainting", "Pusing / pingsan"],
                ["doctorRestriction", "Ada larangan dokter"],
                ["pregnancy", "Kehamilan (placeholder)"],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between rounded-[1.25rem] border border-border bg-card px-4 py-3">
                  <div>
                    <p className="font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">Gunakan jawaban yang paling mendekati kondisi saat ini.</p>
                  </div>
                  <Switch
                    checked={draft.healthFlags[key as keyof typeof draft.healthFlags]}
                    onCheckedChange={(checked) =>
                      updateDraft({
                        healthFlags: {
                          ...draft.healthFlags,
                          [key]: checked,
                        },
                      })
                    }
                    ariaLabel={label}
                  />
                </div>
              ))}
            </div>
            {redFlags ? (
              <StatusBanner
                tone="warning"
                title="Red flag terdeteksi"
                description="DeskFit Coach akan mengarahkan Anda ke track yang lebih aman, menahan intensitas, dan menyarankan konsultasi profesional sebelum progres latihan."
              />
            ) : null}
          </Card>
        ) : null}

        {step === 4 ? (
          <Card className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="walkMinutes">Bisa jalan terus berapa menit?</Label>
              <Select id="walkMinutes" value={String(draft.readiness.walkMinutes)} onChange={(event) => updateDraft({ readiness: { ...draft.readiness, walkMinutes: Number(event.target.value) as 5 | 10 | 20 | 30 } })}>
                <option value="5">5 menit</option>
                <option value="10">10 menit</option>
                <option value="20">20 menit</option>
                <option value="30">30 menit</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="experience">Pengalaman latihan</Label>
              <Select id="experience" value={draft.readiness.exerciseExperience} onChange={(event) => updateDraft({ readiness: { ...draft.readiness, exerciseExperience: event.target.value as OnboardingDraft["readiness"]["exerciseExperience"] } })}>
                <option value="never">Belum pernah</option>
                <option value="sometimes">Kadang-kadang</option>
                <option value="routine">Sudah rutin</option>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-[1.25rem] border border-border bg-card px-4 py-3">
              <div>
                <p className="font-medium">Bisa berdiri dari kursi tanpa tangan</p>
              </div>
              <Switch checked={draft.readiness.chairStandWithoutHands} onCheckedChange={(checked) => updateDraft({ readiness: { ...draft.readiness, chairStandWithoutHands: checked } })} ariaLabel="Berdiri dari kursi tanpa tangan" />
            </div>
            <div className="flex items-center justify-between rounded-[1.25rem] border border-border bg-card px-4 py-3">
              <div>
                <p className="font-medium">Bisa wall push-up</p>
              </div>
              <Switch checked={draft.readiness.wallPushUp} onCheckedChange={(checked) => updateDraft({ readiness: { ...draft.readiness, wallPushUp: checked } })} ariaLabel="Bisa wall push-up" />
            </div>
            <div className="md:col-span-2 flex items-center justify-between rounded-[1.25rem] border border-border bg-card px-4 py-3">
              <div>
                <p className="font-medium">Ada kesulitan mobilitas?</p>
                <p className="text-xs text-muted-foreground">Misalnya sulit jongkok, sulit turun-naik tangga, atau rentang gerak terbatas.</p>
              </div>
              <Switch checked={draft.readiness.mobilityDifficulty} onCheckedChange={(checked) => updateDraft({ readiness: { ...draft.readiness, mobilityDifficulty: checked } })} ariaLabel="Kesulitan mobilitas" />
            </div>
          </Card>
        ) : null}

        {step === 5 ? (
          <Card>
            <p className="mb-4 text-sm text-muted-foreground">
              Pilih semua yang tersedia agar rekomendasi latihan tidak terlalu sempit.
            </p>
            <div className="flex flex-wrap gap-2">
              {equipmentOptions.map((option) => (
                <ToggleChip
                  key={option.value}
                  active={draft.equipment.includes(option.value)}
                  label={option.label}
                  onClick={() => toggleArrayItem(draft.equipment, option.value, "equipment")}
                />
              ))}
            </div>
          </Card>
        ) : null}

        {step === 6 ? (
          <Card className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="mealsPerDay">Makan per hari</Label>
                <Input id="mealsPerDay" type="number" value={draft.eatingPattern.mealsPerDay} onChange={(event) => updateDraft({ eatingPattern: { ...draft.eatingPattern, mealsPerDay: Number(event.target.value) } })} />
              </div>
              <div>
                <Label htmlFor="waterIntake">Perkiraan air minum (liter)</Label>
                <Input id="waterIntake" type="number" step="0.1" value={draft.eatingPattern.waterIntakeLiters} onChange={(event) => updateDraft({ eatingPattern: { ...draft.eatingPattern, waterIntakeLiters: Number(event.target.value) } })} />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="dietStyle">Gaya makan</Label>
                <Select id="dietStyle" value={draft.eatingPattern.dietaryStyle} onChange={(event) => updateDraft({ eatingPattern: { ...draft.eatingPattern, dietaryStyle: event.target.value as OnboardingDraft["eatingPattern"]["dietaryStyle"] } })}>
                  {dietaryStyleOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <Label>Konteks makan paling sering</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {eatingContextOptions.map((option) => (
                  <ToggleChip
                    key={option}
                    active={draft.eatingPattern.contexts.includes(option)}
                    label={option}
                    onClick={() =>
                      toggleArrayItem(draft.eatingPattern.contexts, option, "contexts")
                    }
                  />
                ))}
              </div>
            </div>
            <div>
              <Label>Tantangan paling sering</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {eatingChallengeOptions.map((option) => (
                  <ToggleChip
                    key={option}
                    active={draft.eatingPattern.challenges.includes(option)}
                    label={option}
                    onClick={() =>
                      toggleArrayItem(draft.eatingPattern.challenges, option, "challenges")
                    }
                  />
                ))}
              </div>
            </div>
          </Card>
        ) : null}

        {step === 7 ? (
          <Card className="space-y-4">
            <p className="text-sm leading-6 text-muted-foreground">
              Puasa bersifat opsional. Default kami tetap ritme makan yang stabil, bukan puasa agresif.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {fastingOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`rounded-[1.25rem] border p-4 text-left ${draft.fastingPreference === option.value ? "border-primary bg-primary/8" : "border-border bg-card"}`}
                  onClick={() => updateDraft({ fastingPreference: option.value })}
                >
                  <p className="font-semibold">{option.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {option.value === "16:8"
                      ? "Hanya opt-in, tidak direkomendasikan default."
                      : option.value === "none"
                        ? "Fokus ke meal quality dan jadwal makan dulu."
                        : "Boleh dipakai bila ritme tidur dan energi cukup stabil."}
                  </p>
                </button>
              ))}
            </div>
            {(redFlags || draft.healthFlags.diabetes) ? (
              <StatusBanner
                tone="warning"
                title="Puasa tidak jadi prioritas utama"
                description="Dengan faktor risiko saat ini, coach lebih mengutamakan ritme makan yang teratur, hidrasi, dan energi harian."
              />
            ) : null}
          </Card>
        ) : null}

        {step === 8 ? (
          <Card className="space-y-4">
            {[
              ["standUpReminder", "Pengingat berdiri"],
              ["drinkWaterReminder", "Pengingat minum air"],
              ["mealReminder", "Pengingat makan"],
              ["workoutReminder", "Pengingat latihan"],
              ["sleepReminder", "Pengingat tidur"],
              ["weeklyCheckInReminder", "Pengingat review mingguan"],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-[1.25rem] border border-border bg-card px-4 py-3">
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">Bisa diubah lagi dari profil kapan saja.</p>
                </div>
                <Switch
                  checked={draft.reminders[key as keyof typeof draft.reminders] as boolean}
                  onCheckedChange={(checked) =>
                    updateDraft({
                      reminders: {
                        ...draft.reminders,
                        [key]: checked,
                      },
                    })
                  }
                  ariaLabel={label}
                />
              </div>
            ))}
          </Card>
        ) : null}

        {step === 9 ? (
          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <Card className="space-y-4">
              <Badge className="bg-secondary text-secondary-foreground">Plan awal Anda</Badge>
              <StatusBanner
                tone="success"
                title="Plan sudah siap dipakai"
                description="Ini bukan target yang kaku. DeskFit Coach akan menyesuaikannya lagi setelah melihat konsistensi, energi, dan sinyal nyeri Anda."
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.25rem] bg-muted/60 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Track pengguna</p>
                  <p className="mt-2 font-semibold">{generatedPlan.userTrack}</p>
                </div>
                <div className="rounded-[1.25rem] bg-muted/60 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Workout path</p>
                  <p className="mt-2 font-semibold">{generatedPlan.workoutTrackLabel}</p>
                </div>
                <div className="rounded-[1.25rem] bg-muted/60 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Kalori estimasi</p>
                  <p className="mt-2 font-semibold">
                    {generatedPlan.calorieTargetRange[0]}-{generatedPlan.calorieTargetRange[1]} kkal
                  </p>
                </div>
                <div className="rounded-[1.25rem] bg-muted/60 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Protein</p>
                  <p className="mt-2 font-semibold">
                    {generatedPlan.proteinTargetRange[0]}-{generatedPlan.proteinTargetRange[1]} g
                  </p>
                </div>
                <div className="rounded-[1.25rem] bg-muted/60 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Air minum</p>
                  <p className="mt-2 font-semibold">{generatedPlan.hydrationTargetMl} ml</p>
                </div>
                <div className="rounded-[1.25rem] bg-muted/60 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Puasa</p>
                  <p className="mt-2 font-semibold">
                    {generatedPlan.fastingStatus === "discouraged"
                      ? "Belum diprioritaskan"
                      : generatedPlan.fastingSuggestedProtocol}
                  </p>
                </div>
              </div>

              <div className="rounded-[1.25rem] border border-border bg-card p-4">
                <p className="font-semibold">Preview minggu awal</p>
                <div className="mt-3 grid gap-3">
                  {generatedPlan.weekPreview.slice(0, 4).map((week) => (
                    <div key={week.week} className="rounded-[1rem] bg-muted/60 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">Minggu {week.week}</p>
                        <Badge>{week.phase}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{week.movementTarget}</p>
                      {week.caution ? <p className="mt-2 text-xs text-warning">{week.caution}</p> : null}
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="space-y-4">
              <div className="flex items-start gap-3 rounded-[1.25rem] bg-secondary/55 p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-secondary-foreground" />
                <div>
                  <p className="font-semibold text-secondary-foreground">Yang diprioritaskan lebih dulu</p>
                  <ul className="mt-2 space-y-2 text-sm text-secondary-foreground/90">
                    {generatedPlan.dailyTargets.map((target) => (
                      <li key={target.label}>
                        <span className="font-medium">{target.label}:</span> {target.target}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {generatedPlan.warningMessage ? (
                <StatusBanner
                  tone="warning"
                  title="Catatan keamanan"
                  description={generatedPlan.warningMessage}
                />
              ) : null}

              <div className="rounded-[1.25rem] border border-border bg-card p-4">
                <p className="font-semibold">Sedentary break plan</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Break setiap {generatedPlan.sedentaryBreakEveryMinutes} menit dengan durasi 2-5 menit.
                </p>
              </div>

              <div className="rounded-[1.25rem] border border-border bg-card p-4">
                <p className="font-semibold">Catatan keamanan</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Bila muncul nyeri dada, pusing hebat, sesak berat, atau nyeri sendi memburuk, hentikan latihan dan konsultasi profesional.
                </p>
              </div>
            </Card>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 pb-6">
          <Button variant="ghost" onClick={previousStep} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>
          {step === steps.length - 1 ? (
            <Button onClick={handleFinish}>
              Selesai dan buka dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={nextStep}>
              Lanjut
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
