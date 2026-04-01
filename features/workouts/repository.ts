import { getAppRepository } from "@/db/repositories";

export async function getWorkoutState(userId: string) {
  return getAppRepository().getAppState(userId);
}
