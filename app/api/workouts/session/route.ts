import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireApiAppUser } from "@/app/api/_helpers";
import {
  markWorkoutCompletedForUser,
  markWorkoutStartedForUser,
  rateWorkoutEffortForUser,
} from "@/features/workouts/service";

export async function POST(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const payload = await request.json();
  const action = payload.action ?? "complete";

  if (action === "start") {
    const state = await markWorkoutStartedForUser(appUser.id, payload);
    return jsonOk({ state });
  }

  const state = await markWorkoutCompletedForUser(appUser.id, payload);
  return jsonOk({ state });
}

export async function PATCH(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const state = await rateWorkoutEffortForUser(appUser.id, await request.json());
  return jsonOk({ state });
}
