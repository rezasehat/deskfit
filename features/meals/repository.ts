import { getAppRepository } from "@/db/repositories";

export async function getDailyNutritionSummary(userId: string, date: string) {
  return getAppRepository().getDailyNutritionSummary(userId, date);
}

export async function getMealRecommendations(userId: string, selectedFoodIds: string[]) {
  return getAppRepository().getMealRecommendations(userId, selectedFoodIds);
}
