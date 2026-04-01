"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, MoonStar, Shield, SlidersHorizontal, UserRound, Users } from "lucide-react";
import { AuthRequiredState } from "@/components/auth/auth-required-state";
import { ScreenShell } from "@/components/layout/screen-shell";
import { useAppStore } from "@/components/providers/app-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusBanner } from "@/components/ui/status-banner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { dietaryStyleOptions, equipmentOptions, fastingOptions } from "@/data/options";
import { MediaFileButton } from "@/features/storage/media-file-button";
import { MediaGallery } from "@/features/storage/media-gallery";
import { useMediaAssets } from "@/hooks/use-media-assets";
import type { OnboardingDraft } from "@/types";

export function ProfileScreen() {
  const {
    activeProfile,
    exportData,
    resetToDemo,
    selectProfile,
    state,
    updateProfile,
  } = useAppStore();
  const [showExport, setShowExport] = useState(false);
  const [storageFeedback, setStorageFeedback] = useState<{
    tone: "success" | "warning" | "info";
    title: string;
    description: string;
  } | null>(null);
  const {
    assets: avatarAssets,
    isLoading: avatarLoading,
    isUploading: avatarUploading,
    isDeleting: deletingAvatarId,
    error: avatarError,
    upload: uploadAvatar,
    remove: removeAvatar,
  } = useMediaAssets({
    kind: "avatar",
    enabled: Boolean(activeProfile),
    limit: 1,
  });
  const form = activeProfile;

  if (!activeProfile || !form) {
    return (
      <ScreenShell
        eyebrow="Profil"
        title="Pengaturan"
        description="Aktifkan profil dulu untuk mengubah preferensi dan reminder."
      >
        <AuthRequiredState />
      </ScreenShell>
    );
  }

  const applyUpdate = (partial: Partial<OnboardingDraft>) => {
    const next = {
      ...form,
      ...partial,
      healthFlags: {
        ...form.healthFlags,
        ...partial.healthFlags,
      },
      reminders: {
        ...form.reminders,
        ...partial.reminders,
        preferredBlocks:
          partial.reminders?.preferredBlocks ?? form.reminders.preferredBlocks,
      },
      eatingPattern: {
        ...form.eatingPattern,
        ...partial.eatingPattern,
      },
      readiness: {
        ...form.readiness,
        ...partial.readiness,
      },
      equipment: partial.equipment ?? form.equipment,
    };
    updateProfile(next);
  };

  return (
    <ScreenShell
      eyebrow="Profil"
      title="Pengaturan pribadi"
      description="Ubah preferensi, reminder, kesehatan, dan akses alat tanpa kehilangan progres Anda."
      actions={<Badge className="bg-secondary text-secondary-foreground">{state.mode}</Badge>}
    >
      <Card>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="display-font text-xl font-semibold">{activeProfile.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeProfile.email ?? "Guest / demo mode"} • {activeProfile.generatedPlan.workoutTrackLabel}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ghost">
              <Link href="/onboarding">Edit onboarding</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/profil/storage">Storage admin</Link>
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
        <Card>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Profil dasar</h2>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="name">Nama</Label>
              <Input id="name" value={form.name} onChange={(event) => applyUpdate({ name: event.target.value })} />
            </div>
            <div>
              <Label htmlFor="goal">Tujuan</Label>
              <Select id="goal" value={form.goal} onChange={(event) => applyUpdate({ goal: event.target.value as OnboardingDraft["goal"] })}>
                <option value="turun-berat-badan">Turun berat badan</option>
                <option value="kurangi-lemak">Kurangi lemak</option>
                <option value="tingkatkan-stamina">Tingkatkan stamina</option>
                <option value="mulai-aktif">Mulai aktif bergerak</option>
                <option value="siap-mulai-gym">Siap mulai gym</option>
                <option value="jaga-berat-badan">Jaga berat badan</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="weightKg">Berat badan</Label>
              <Input id="weightKg" type="number" value={form.weightKg} onChange={(event) => applyUpdate({ weightKg: Number(event.target.value) })} />
            </div>
            <div>
              <Label htmlFor="waistCm">Lingkar pinggang</Label>
              <Input id="waistCm" type="number" value={form.waistCm ?? ""} onChange={(event) => applyUpdate({ waistCm: Number(event.target.value) || undefined })} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Health flags</h2>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["kneePain", "Nyeri lutut"],
              ["backPain", "Nyeri punggung"],
              ["hypertension", "Hipertensi"],
              ["diabetes", "Diabetes"],
              ["heartHistory", "Riwayat jantung"],
              ["shortnessOfBreath", "Sesak ringan"],
              ["chestPain", "Nyeri dada"],
              ["dizzinessOrFainting", "Pusing / pingsan"],
              ["doctorRestriction", "Larangan dokter"],
              ["pregnancy", "Kehamilan"],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-[1.1rem] border border-border bg-card px-4 py-3">
                <p className="text-sm font-medium">{label}</p>
                <Switch
                  checked={form.healthFlags[key as keyof typeof form.healthFlags]}
                  onCheckedChange={(checked) =>
                    applyUpdate({
                      healthFlags: {
                        ...form.healthFlags,
                        [key]: checked,
                      },
                    })
                  }
                  ariaLabel={label}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <h2 className="font-semibold">Reminder settings</h2>
          <div className="mt-4 space-y-3">
            {[
              ["standUpReminder", "Pengingat berdiri"],
              ["drinkWaterReminder", "Pengingat minum air"],
              ["mealReminder", "Pengingat makan"],
              ["workoutReminder", "Pengingat latihan"],
              ["sleepReminder", "Pengingat tidur"],
              ["weeklyCheckInReminder", "Review mingguan"],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between rounded-[1.1rem] bg-muted/60 px-4 py-3">
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">Dummy notifications abstraction siap dikembangkan.</p>
                </div>
                <Switch
                  checked={form.reminders[key as keyof typeof form.reminders] as boolean}
                  onCheckedChange={(checked) =>
                    applyUpdate({
                      reminders: {
                        ...form.reminders,
                        [key]: checked,
                      },
                    })
                  }
                  ariaLabel={label}
                />
              </div>
            ))}
            <div className="rounded-[1.1rem] border border-border bg-card p-4">
              <p className="font-medium">Preview notifikasi berikutnya</p>
              <div className="mt-3 space-y-2">
                {state.reminders.map((reminder) => (
                  <div key={reminder.id} className="rounded-xl bg-muted/60 px-3 py-2 text-sm">
                    <p className="font-medium">{reminder.title}</p>
                    <p className="text-xs text-muted-foreground">{reminder.nextTrigger}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">Puasa dan pola makan</h2>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="fastingPreference">Preferensi puasa</Label>
              <Select id="fastingPreference" value={form.fastingPreference} onChange={(event) => applyUpdate({ fastingPreference: event.target.value as OnboardingDraft["fastingPreference"] })}>
                {fastingOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="dietaryStyle">Gaya makan</Label>
              <Select id="dietaryStyle" value={form.eatingPattern.dietaryStyle} onChange={(event) => applyUpdate({ eatingPattern: { ...form.eatingPattern, dietaryStyle: event.target.value as OnboardingDraft["eatingPattern"]["dietaryStyle"] } })}>
                {dietaryStyleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="waterIntake">Perkiraan air saat ini (liter)</Label>
              <Input id="waterIntake" type="number" step="0.1" value={form.eatingPattern.waterIntakeLiters} onChange={(event) => applyUpdate({ eatingPattern: { ...form.eatingPattern, waterIntakeLiters: Number(event.target.value) } })} />
            </div>
            <div className="rounded-[1.1rem] bg-accent/70 p-4 text-sm text-accent-foreground">
              Saran app: {activeProfile.generatedPlan.fastingStatus === "discouraged" ? "tunda puasa dulu" : `opsi awal ${activeProfile.generatedPlan.fastingSuggestedProtocol}`} sambil menjaga tidur dan hidrasi.
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Equipment access</h2>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {equipmentOptions.map((option) => (
            <ToggleChip
              key={option.value}
              active={form.equipment.includes(option.value)}
              label={option.label}
              onClick={() => {
                const next = form.equipment.includes(option.value)
                  ? form.equipment.filter((item) => item !== option.value)
                  : [...form.equipment, option.value];
                applyUpdate({ equipment: next as OnboardingDraft["equipment"] });
              }}
            />
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center gap-2">
          <UserRound className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Avatar privat</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Placeholder ini sudah memakai storage layer yang sama dengan foto progres dan foto makan. Nanti bisa dipakai untuk avatar profil yang lebih lengkap.
        </p>
        <div className="mt-4 space-y-4">
          {storageFeedback ? (
            <StatusBanner
              tone={storageFeedback.tone}
              title={storageFeedback.title}
              description={storageFeedback.description}
            />
          ) : null}
          <MediaFileButton
            kind="avatar"
            label="Upload avatar privat"
            helper="Gunakan gambar ringan agar proses upload cepat dan nyaman di mobile."
            busy={avatarUploading}
            onFileSelected={async (file) => {
              try {
                await uploadAvatar(file, {
                  metadata: {
                    source: "profile-screen",
                  },
                });
                setStorageFeedback({
                  tone: "success",
                  title: "Avatar privat tersimpan",
                  description: "File sudah masuk ke storage privat app. Penyambungan ke avatar global profil bisa ditambahkan di iterasi berikutnya.",
                });
              } catch (error) {
                setStorageFeedback({
                  tone: "warning",
                  title: "Avatar belum berhasil diunggah",
                  description:
                    error instanceof Error
                      ? error.message
                      : "Coba lagi sebentar.",
                });
              }
            }}
          />
          <MediaGallery
            title="Preview avatar"
            description="Saat ini hanya menyimpan file privat dan preview-nya. Belum mengganti avatar global profil di seluruh app."
            assets={avatarAssets}
            isLoading={avatarLoading}
            error={avatarError}
            deletingId={deletingAvatarId}
            onDelete={async (assetId) => {
              try {
                await removeAvatar(assetId);
                setStorageFeedback({
                  tone: "info",
                  title: "Avatar privat dihapus",
                  description: "File ini tidak akan ditampilkan lagi dari profil.",
                });
              } catch (error) {
                setStorageFeedback({
                  tone: "warning",
                  title: "Avatar belum bisa dihapus",
                  description:
                    error instanceof Error
                      ? error.message
                      : "Coba lagi sebentar.",
                });
              }
            }}
            emptyTitle="Belum ada avatar privat"
            emptyDescription="Bila belum perlu, bagian ini aman untuk dilewati. Upload avatar tetap opsional."
          />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
        <Card>
          <div className="flex items-center gap-2">
            <MoonStar className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Tema & disclaimer</h2>
          </div>
          <div className="mt-4 space-y-3">
            <div className="rounded-[1.1rem] bg-muted/60 p-4 text-sm text-muted-foreground">
              Theme toggle masih opsional di MVP ini. Design system sudah siap bila nanti ingin menambah light/dark mode.
            </div>
            <div className="rounded-[1.1rem] border border-border bg-card p-4 text-sm text-muted-foreground">
              DeskFit Coach tidak memberikan diagnosis medis. Bila ada nyeri dada, pingsan, sesak berat, atau pembatasan dokter, gunakan jalur aman dan konsultasikan kondisi Anda.
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Export data placeholder</h2>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setShowExport((current) => !current)}>
              {showExport ? "Sembunyikan JSON" : "Tampilkan JSON"}
            </Button>
            {state.mode !== "live" ? (
              <Button variant="ghost" onClick={() => void resetToDemo()}>
                Reset ke demo data
              </Button>
            ) : null}
          </div>
          {showExport ? (
            <Textarea className="mt-4 font-mono text-xs" value={exportData()} readOnly />
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Struktur export siap dipakai untuk CSV / JSON / sinkronisasi cloud di iterasi berikutnya.
            </p>
          )}
        </Card>
      </div>

      {state.mode !== "live" ? (
        <Card>
          <h2 className="font-semibold">Demo personas</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {state.profiles.slice(0, 3).map((profile) => (
              <button
                key={profile.id}
                type="button"
                className="rounded-[1.1rem] border border-border bg-card p-4 text-left hover:bg-muted"
                onClick={() => void selectProfile(profile.id)}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{profile.name}</p>
                  <Badge>{profile.generatedPlan.workoutTrackLabel}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{profile.goal.replaceAll("-", " ")}</p>
              </button>
            ))}
          </div>
        </Card>
      ) : null}
    </ScreenShell>
  );
}
