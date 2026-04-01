import type { MealLog, ProgressEntry, WorkoutSession } from "@/types";
import { adherenceScore } from "@/lib/coach-engine";

export function evaluateAdherence(input: {
  mealLogs: MealLog[];
  workoutSessions: WorkoutSession[];
  progressEntries: ProgressEntry[];
}) {
  return adherenceScore(input);
}
