import { getAppRepository } from "@/db/repositories";

export async function getWeeklyReviewState(userId: string) {
  return getAppRepository().getAppState(userId);
}
