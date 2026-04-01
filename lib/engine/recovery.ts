import type { ProgressEntry, WorkoutSession } from "@/types";
import { recoveryScore } from "@/lib/coach-engine";

export function evaluateRecovery(input: {
  progressEntries: ProgressEntry[];
  workoutSessions: WorkoutSession[];
}) {
  return recoveryScore(input);
}
