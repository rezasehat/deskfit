import { getAppRepository } from "@/db/repositories";

export async function getProfileState(userId: string) {
  return getAppRepository().getAppState(userId);
}
