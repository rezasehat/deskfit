import "server-only";

import { getAppMode } from "@/lib/runtime";
import { liveRepository } from "@/db/repositories/live-repository";
import { mockRepository } from "@/db/repositories/mock-repository";

export function getAppRepository() {
  return getAppMode() === "live" ? liveRepository : mockRepository;
}

export { liveRepository, mockRepository };
