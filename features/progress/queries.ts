import { getAppRepository } from "@/db/repositories";

export async function getProgressOverview(userId: string) {
  return getAppRepository().getAppState(userId);
}
