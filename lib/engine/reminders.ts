import type { OnboardingDraft, ReminderPreview } from "@/types";
import { generatePlan } from "@/lib/coach-engine";
import { buildReminderPreview } from "@/services/notifications";

export function generateReminderCadence(profile: OnboardingDraft) {
  const plan = generatePlan(profile);
  return {
    reminderFrequencyMinutes: plan.reminderFrequencyMinutes,
    sedentaryBreakEveryMinutes: plan.sedentaryBreakEveryMinutes,
  };
}

export function generateReminderPreview(profile: OnboardingDraft): ReminderPreview[] {
  return buildReminderPreview(profile.reminders);
}
