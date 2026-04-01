import type { OnboardingDraft } from "@/types";
import { readinessScore } from "@/lib/coach-engine";

export function evaluateReadiness(profile: OnboardingDraft) {
  return readinessScore(profile);
}
