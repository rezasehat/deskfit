import type { OnboardingDraft } from "@/types";
import { riskScore } from "@/lib/coach-engine";

export function evaluateRisk(profile: OnboardingDraft) {
  return riskScore(profile);
}
