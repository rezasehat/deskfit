import { getAppRepository } from "@/db/repositories";
import { getTodayKey } from "@/lib/utils";

export async function getDashboardData(userId: string, date = getTodayKey()) {
  const repository = getAppRepository();
  const [state, nutrition] = await Promise.all([
    repository.getAppState(userId),
    repository.getDailyNutritionSummary(userId, date),
  ]);

  return {
    state,
    nutrition,
  };
}
