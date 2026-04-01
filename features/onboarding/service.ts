import { getAppRepository } from "@/db/repositories";
import {
  onboardingDraftSchema,
  onboardingDraftUpdateSchema,
} from "@/features/onboarding/validation";

export async function saveOnboardingDraftForUser(userId: string, input: unknown) {
  const payload = onboardingDraftUpdateSchema.parse(input);
  return getAppRepository().saveOnboardingDraft(userId, payload);
}

export async function completeOnboardingForUser(userId: string, input: unknown) {
  const payload = onboardingDraftSchema.parse(input);
  return getAppRepository().completeOnboarding(userId, payload);
}
