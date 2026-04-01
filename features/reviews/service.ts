import { getWeeklyReviewState } from "@/features/reviews/repository";

export async function getLatestWeeklyReviewForUser(userId: string) {
  const state = await getWeeklyReviewState(userId);
  return state.weeklyReviews[0] ?? null;
}
