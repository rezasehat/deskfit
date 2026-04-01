import type { ProgressEntry } from "@/types";
import { progressScore } from "@/lib/coach-engine";

export function evaluateProgress(entries: ProgressEntry[]) {
  return progressScore(entries);
}
