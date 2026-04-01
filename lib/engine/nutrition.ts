import type { GeneratedPlan, OnboardingDraft } from "@/types";
import { generatePlan, type WeeklySignals } from "@/lib/coach-engine";

export interface NutritionRecommendation {
  calorieTargetRange: GeneratedPlan["calorieTargetRange"];
  proteinTargetRange: GeneratedPlan["proteinTargetRange"];
  hydrationTargetMl: number;
  fastingStatus: GeneratedPlan["fastingStatus"];
  fastingSuggestedProtocol: GeneratedPlan["fastingSuggestedProtocol"];
  mealFocus: string[];
}

export function generateNutritionTargets(
  profile: OnboardingDraft,
  signals: WeeklySignals = {},
): NutritionRecommendation {
  const plan = generatePlan(profile, signals);

  return {
    calorieTargetRange: plan.calorieTargetRange,
    proteinTargetRange: plan.proteinTargetRange,
    hydrationTargetMl: plan.hydrationTargetMl,
    fastingStatus: plan.fastingStatus,
    fastingSuggestedProtocol: plan.fastingSuggestedProtocol,
    mealFocus: [
      "Utamakan protein di makan utama.",
      "Siapkan opsi makan kantor yang lebih realistis, bukan perfeksionis.",
      plan.fastingStatus === "discouraged"
        ? "Jaga ritme makan dulu, puasa belum jadi prioritas."
        : "Gunakan puasa hanya bila ritme makan dan energi sudah stabil.",
    ],
  };
}
