import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireApiAppUser } from "@/app/api/_helpers";
import { logSedentaryBreakForUser } from "@/features/workouts/service";

export async function POST(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const state = await logSedentaryBreakForUser(appUser.id, await request.json());
  return jsonOk({ state });
}
