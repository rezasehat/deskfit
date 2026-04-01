import { getAppRepository } from "@/db/repositories";
import {
  hydrationLogSchema,
  mealLogSchema,
  mealLogUpdateSchema,
} from "@/features/meals/validation";

export async function addMealLogForUser(userId: string, input: unknown) {
  return getAppRepository().addMealLog(userId, mealLogSchema.parse(input));
}

export async function updateMealLogForUser(
  userId: string,
  mealLogId: string,
  input: unknown,
) {
  return getAppRepository().updateMealLog(
    userId,
    mealLogId,
    mealLogUpdateSchema.parse(input),
  );
}

export async function deleteMealLogForUser(userId: string, mealLogId: string) {
  return getAppRepository().deleteMealLog(userId, mealLogId);
}

export async function addHydrationLogForUser(userId: string, input: unknown) {
  const payload = hydrationLogSchema.parse(input);
  return getAppRepository().addHydrationLog(userId, payload.amountMl, payload.date);
}
