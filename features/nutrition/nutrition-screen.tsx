"use client";

import { useMemo, useState } from "react";
import {
  Clock4,
  Droplets,
  GlassWater,
  PlusCircle,
  Search,
  Sparkles,
  Utensils,
} from "lucide-react";
import { AuthRequiredState } from "@/components/auth/auth-required-state";
import { ScreenShell } from "@/components/layout/screen-shell";
import { useAppStore } from "@/components/providers/app-store-provider";
import { PrivateImage } from "@/components/storage/private-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ScreenSkeleton } from "@/components/ui/screen-skeleton";
import { SectionTitle } from "@/components/ui/section-title";
import { Select } from "@/components/ui/select";
import { StatusBanner } from "@/components/ui/status-banner";
import { MediaFileButton } from "@/features/storage/media-file-button";
import { MediaGallery } from "@/features/storage/media-gallery";
import { useMediaAssets } from "@/hooks/use-media-assets";
import { buildFoodSwapSuggestions, buildWeeklyMealPlan } from "@/lib/coach-engine";
import { getCountdownText, getTodayKey } from "@/lib/utils";
import type { MealType } from "@/types";

const mealOptions: MealType[] = ["sarapan", "makan-siang", "makan-malam", "snack"];
const fastingWindows = {
  none: null,
  "12:12": ["07:00", "19:00"],
  "14:10": ["09:00", "19:00"],
  "16:8": ["10:00", "18:00"],
} as const;

export function NutritionScreen() {
  const {
    activeProfile,
    foodItems,
    isReady,
    state,
    logMeal,
    addHydration,
  } = useAppStore();
  const [search, setSearch] = useState("");
  const [mealType, setMealType] = useState<MealType>("sarapan");
  const [selectedFoodIds, setSelectedFoodIds] = useState<string[]>([]);
  const [pendingMealPhoto, setPendingMealPhoto] = useState<File | null>(null);
  const [linkedMealPhotos, setLinkedMealPhotos] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{
    tone: "success" | "highlight" | "info" | "warning";
    title: string;
    description: string;
  } | null>(null);
  const {
    assets: mealPhotos,
    isLoading: mealPhotosLoading,
    isUploading: mealPhotosUploading,
    isDeleting: deletingMealPhotoId,
    error: mealPhotosError,
    upload: uploadMealPhoto,
    remove: removeMealPhoto,
  } = useMediaAssets({
    kind: "meal_photo",
    enabled: Boolean(activeProfile),
    limit: 6,
  });

  const today = getTodayKey();

  const todayLogs = useMemo(() => {
    if (!activeProfile) return [];
    return state.mealLogs.filter((item) => item.userId === activeProfile.id && item.date === today);
  }, [activeProfile, state.mealLogs, today]);

  const todayTotals = useMemo(
    () =>
      todayLogs.reduce(
        (acc, log) => ({
          kcal: acc.kcal + log.totalKcal,
          protein: acc.protein + log.totalProtein,
          fiber: acc.fiber + log.totalFiber,
        }),
        { kcal: 0, protein: 0, fiber: 0 },
      ),
    [todayLogs],
  );

  const filteredFoods = useMemo(() => {
    const normalized = search.toLowerCase();
    return foodItems.filter(
      (item) =>
        item.name.toLowerCase().includes(normalized) ||
        item.tags.some((tag) => tag.toLowerCase().includes(normalized)),
    );
  }, [foodItems, search]);

  const swapSuggestions = useMemo(
    () => buildFoodSwapSuggestions(selectedFoodIds),
    [selectedFoodIds],
  );

  if (!isReady) {
    return (
      <ScreenShell
        eyebrow="Makan"
        title="Catatan makan"
        description="Sedang memuat log makan dan rekomendasi lokal Anda."
      >
        <ScreenSkeleton />
      </ScreenShell>
    );
  }

  if (!activeProfile) {
    return (
      <ScreenShell
        eyebrow="Makan"
        title="Catatan makan"
        description="DeskFit Coach butuh profil aktif untuk membuat rekomendasi makanan yang pas."
      >
        <AuthRequiredState />
      </ScreenShell>
    );
  }

  const mealPlan = buildWeeklyMealPlan(activeProfile);
  const waterToday =
    state.progressEntries.find((item) => item.userId === activeProfile.id && item.date === today)?.waterMl ?? 0;
  const fastingWindow = fastingWindows[activeProfile.generatedPlan.fastingSuggestedProtocol];

  return (
    <ScreenShell
      eyebrow="Makan"
      title="Ringkas, lokal, dan realistis"
      description="Catat makan dengan contoh makanan Indonesia, lalu biarkan coach memberi saran swap yang masuk akal."
      actions={<Badge>{activeProfile.eatingPattern.contexts[0] ?? "Rumah"}</Badge>}
    >
      {feedback ? (
        <StatusBanner
          tone={feedback.tone}
          title={feedback.title}
          description={feedback.description}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Kalori</p>
          <p className="display-font mt-2 text-2xl font-semibold">{todayTotals.kcal}</p>
          <p className="text-sm text-muted-foreground">
            dari {activeProfile.generatedPlan.calorieTargetRange[1]} kkal
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Protein</p>
          <p className="display-font mt-2 text-2xl font-semibold">{Math.round(todayTotals.protein)} g</p>
          <p className="text-sm text-muted-foreground">
            target minimal {activeProfile.generatedPlan.proteinTargetRange[0]} g
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Fiber</p>
          <p className="display-font mt-2 text-2xl font-semibold">{Math.round(todayTotals.fiber)} g</p>
          <p className="text-sm text-muted-foreground">Tambahkan sayur atau buah bila masih rendah.</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Air minum</p>
          <p className="display-font mt-2 text-2xl font-semibold">{waterToday} ml</p>
          <p className="text-sm text-muted-foreground">
            target {activeProfile.generatedPlan.hydrationTargetMl} ml
          </p>
        </Card>
      </div>

      <Card>
        <SectionTitle title="Catat makanan" description="Pilih waktu makan, centang makanan, lalu simpan dalam sekali tap." />
        <div className="mt-4 grid gap-4 md:grid-cols-[0.4fr_0.6fr]">
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">Waktu makan</label>
              <Select value={mealType} onChange={(event) => setMealType(event.target.value as MealType)}>
                {mealOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Cari makanan lokal</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-11"
                  placeholder="Cari nasi, ayam, kopi susu..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>
            <div className="rounded-[1.25rem] bg-muted/60 p-4">
              <p className="font-semibold">Pilihan cepat</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["nasi-putih", "ayam-bakar", "kopi-susu", "tempe", "gorengan", "gado-gado"].map((foodId) => {
                  const item = foodItems.find((food) => food.id === foodId);
                  if (!item) return null;
                  const active = selectedFoodIds.includes(foodId);
                  return (
                    <button
                      key={foodId}
                      type="button"
                      className={`rounded-full border px-3 py-2 text-sm ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
                      onClick={() =>
                        setSelectedFoodIds((current) =>
                          current.includes(foodId)
                            ? current.filter((id) => id !== foodId)
                            : [...current, foodId],
                        )
                      }
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <Button
              className="w-full"
              onClick={async () => {
                if (!selectedFoodIds.length) return;
                let mealLogged = false;

                try {
                  const mealLogId = await logMeal({ mealType, foodIds: selectedFoodIds });
                  mealLogged = true;

                  if (pendingMealPhoto) {
                    const uploadedAsset = await uploadMealPhoto(pendingMealPhoto, {
                      metadata: {
                        mealType,
                        date: today,
                        foodIds: selectedFoodIds,
                      },
                      relatedEntityId: mealLogId,
                    });
                    if (mealLogId && uploadedAsset?.id) {
                      setLinkedMealPhotos((current) => ({
                        ...current,
                        [mealLogId]: uploadedAsset.id,
                      }));
                    }
                  }

                  setFeedback({
                    tone: "success",
                    title: "Makan berhasil dicatat",
                    description: pendingMealPhoto
                      ? "Mantap. Log makan dan foto meal Anda sama-sama tersimpan secara privat."
                      : "Mantap. Log ini akan dipakai untuk saran swap, review mingguan, dan target protein Anda.",
                  });
                  setPendingMealPhoto(null);
                  setSelectedFoodIds([]);
                } catch (error) {
                  if (mealLogged) {
                    setPendingMealPhoto(null);
                    setSelectedFoodIds([]);
                  }

                  setFeedback({
                    tone: "warning",
                    title: mealLogged
                      ? "Log makan tersimpan, foto belum"
                      : "Log makan belum tersimpan",
                    description:
                      mealLogged
                        ? "Catatan makan Anda sudah masuk. Hanya lampiran foto yang belum berhasil diunggah, jadi Anda bisa lanjut tanpa mengulang log makan."
                        : error instanceof Error
                          ? error.message
                          : "Coba lagi sebentar. Bila storage belum aktif, Anda tetap bisa simpan log makan tanpa foto.",
                  });
                }
              }}
            >
              <Utensils className="h-4 w-4" />
              Simpan log makan
            </Button>
            <MediaFileButton
              kind="meal_photo"
              label="Foto makan opsional"
              helper="Pilih foto dulu, lalu file akan ikut diunggah saat Anda menyimpan log makan."
              selectedName={pendingMealPhoto?.name ?? null}
              busy={mealPhotosUploading}
              onFileSelected={async (file) => {
                setPendingMealPhoto(file);
                setFeedback({
                  tone: "info",
                  title: "Foto siap dilampirkan",
                  description: "Setelah Anda menekan Simpan log makan, foto ini akan ikut disimpan secara privat.",
                });
              }}
            />
            <p className="text-xs text-muted-foreground">
              {selectedFoodIds.length
                ? `${selectedFoodIds.length} item dipilih untuk ${mealType.replace("-", " ")}.`
                : "Belum ada item dipilih."}
            </p>
          </div>

          <div className="surface-card rounded-[1.25rem] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">Daftar makanan</p>
              <Badge>{filteredFoods.length} item</Badge>
            </div>
            <div className="mt-3 max-h-[28rem] space-y-3 overflow-y-auto pr-1">
              {filteredFoods.map((item) => {
                const active = selectedFoodIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelectedFoodIds((current) =>
                        current.includes(item.id)
                          ? current.filter((foodId) => foodId !== item.id)
                          : [...current, item.id],
                      )
                    }
                    className={`w-full rounded-[1.1rem] border p-3 text-left ${active ? "border-primary bg-primary/8" : "border-border bg-background"}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.portion}</p>
                      </div>
                      <Badge>{item.kcal} kkal</Badge>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Protein {item.protein} g • Fiber {item.fiber} g
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.92fr]">
        <Card>
          <SectionTitle title="Ringkasan hari ini" description="Walau baru sempat log satu makan, coach tetap bisa memberi arahan yang berguna." />
          <div className="mt-4 space-y-4">
            {todayLogs.length ? (
              <div className="space-y-3">
                {todayLogs.map((log) => (
                  <div key={log.id} className="rounded-[1.1rem] bg-muted/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold capitalize">{log.mealType.replace("-", " ")}</p>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {log.foodIds
                            .map((foodId) => foodItems.find((item) => item.id === foodId)?.name ?? foodId)
                            .join(", ")}
                        </p>
                      </div>
                      <Badge className="shrink-0 bg-secondary text-secondary-foreground">{log.totalKcal} kkal</Badge>
                    </div>
                    {log.mealPhotoAssetId ?? linkedMealPhotos[log.id] ? (
                      <div className="mt-3">
                        <PrivateImage
                          mediaId={log.mealPhotoAssetId ?? linkedMealPhotos[log.id]!}
                          alt={`Foto ${log.mealType}`}
                          className="h-28 w-full max-w-[10rem]"
                        />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Belum ada log makan hari ini"
                description="Mulai dari makan utama yang paling mudah Anda ingat. Satu log saja sudah cukup untuk memberi konteks ke coach."
                action={
                  <Button variant="ghost" size="sm" onClick={() => setSearch("nasi")}>
                    <PlusCircle className="h-4 w-4" />
                    Mulai dari makanan sederhana
                  </Button>
                }
              />
            )}

            <MediaGallery
              title="Foto makan terbaru"
              description="Foto opsional ini membantu review mingguan memahami pola porsi dan konteks makan di dunia nyata."
              assets={mealPhotos}
              isLoading={mealPhotosLoading}
              error={mealPhotosError}
              deletingId={deletingMealPhotoId}
              onDelete={async (assetId) => {
                try {
                  await removeMealPhoto(assetId);
                  setFeedback({
                    tone: "info",
                    title: "Foto makan dihapus",
                    description: "Log makan tetap aman. Hanya lampiran fotonya yang tidak ditampilkan lagi.",
                  });
                } catch (error) {
                  setFeedback({
                    tone: "warning",
                    title: "Foto makan belum bisa dihapus",
                    description:
                      error instanceof Error
                        ? error.message
                        : "Coba lagi sebentar.",
                  });
                }
              }}
              emptyTitle="Belum ada foto makan"
              emptyDescription="Tambahkan foto bila ingin memudahkan review porsi, konteks makan di luar, atau pola saat lembur."
            />
          </div>
        </Card>

        <Card>
          <SectionTitle title="Saran swap yang lebih realistis" description="Bukan mengganti total, tapi menggeser pilihan supaya lebih mudah dijalani." />
          <div className="mt-4 space-y-3">
            {swapSuggestions.length ? (
              swapSuggestions.map((item) => (
                <div key={item.id} className="rounded-[1.1rem] border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-1 text-sm text-foreground">{item.swapLabel}</p>
                    </div>
                    <Badge className="bg-secondary text-secondary-foreground">Coach pick</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.reason}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">{item.coachNote}</p>
                </div>
              ))
            ) : (
              <div className="rounded-[1.1rem] bg-muted/60 p-4 text-sm text-muted-foreground">
                Pilih makanan dulu untuk melihat saran yang lebih dekat dengan kebiasaan makan orang Indonesia, bukan sekadar daftar “makanan sehat”.
              </div>
            )}

            <div className="rounded-[1.1rem] bg-secondary/50 p-4">
              <p className="font-semibold text-secondary-foreground">Makan di luar helper</p>
              <p className="mt-2 text-sm text-secondary-foreground/90">
                Pilih 1 lauk tinggi protein, minta nasi setengah bila porsinya besar, lalu tambah
                air putih sebelum minuman manis.
              </p>
            </div>

            <div className="rounded-[1.1rem] bg-accent/70 p-4">
              <p className="font-semibold text-accent-foreground">Lembur mode</p>
              <p className="mt-2 text-sm text-accent-foreground/90">
                Prioritaskan combo cepat seperti yogurt + buah, telur + roti gandum, soto ayam,
                atau bakso dengan tambahan tahu dan tanpa gorengan.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.96fr_1.04fr]">
        <Card>
          <SectionTitle title="Puasa opsional" description="Tidak didorong agresif untuk pemula." />
          <div className="mt-4 space-y-4">
            <div className="rounded-[1.2rem] border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Clock4 className="h-4 w-4 text-primary" />
                <p className="font-semibold">Status puasa</p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {activeProfile.generatedPlan.fastingStatus === "discouraged"
                  ? "Untuk sekarang, coach lebih memprioritaskan ritme makan dan hidrasi."
                  : fastingWindow
                    ? getCountdownText(fastingWindow[0], fastingWindow[1])
                    : "Puasa tetap opsional. Jika belum nyaman, tidak perlu dipaksakan."}
              </p>
            </div>
            <div className="rounded-[1.2rem] border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <GlassWater className="h-4 w-4 text-secondary-foreground" />
                <p className="font-semibold">Support hidrasi</p>
              </div>
              <ProgressBar className="mt-3" value={(waterToday / activeProfile.generatedPlan.hydrationTargetMl) * 100} />
              <Button
                className="mt-3 w-full"
                variant="secondary"
                onClick={() => {
                  addHydration(250);
                  setFeedback({
                    tone: "success",
                    title: "Air minum tercatat",
                    description: "Bagus. Hidrasi yang lebih rapi membantu rasa kenyang, energi, dan puasa tetap aman bila diaktifkan.",
                  });
                }}
              >
                <Droplets className="h-4 w-4" />
                Tambah 250 ml
              </Button>
            </div>
            {activeProfile.generatedPlan.warningMessage ? (
              <div className="rounded-[1.2rem] border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
                {activeProfile.generatedPlan.warningMessage}
              </div>
            ) : null}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Plan makan mingguan" description="Office-friendly dan mudah diulang." />
          <div className="mt-4 grid gap-3">
            {mealPlan.map((day) => (
              <div key={day.day} className="rounded-[1.1rem] bg-muted/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{day.day}</p>
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <p><span className="font-medium text-foreground">Sarapan:</span> {day.breakfast}</p>
                  <p><span className="font-medium text-foreground">Siang:</span> {day.lunch}</p>
                  <p><span className="font-medium text-foreground">Malam:</span> {day.dinner}</p>
                  <p><span className="font-medium text-foreground">Snack:</span> {day.snack}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </ScreenShell>
  );
}
