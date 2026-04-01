import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireApiAppUser } from "@/app/api/_helpers";
import { getAppRepository } from "@/db/repositories";
import { onboardingDraftUpdateSchema } from "@/features/onboarding/validation";

export async function POST(request: NextRequest) {
  const appUser = await requireApiAppUser();
  if (!appUser) {
    return jsonError("Sesi tidak ditemukan.", 401);
  }

  const payload = onboardingDraftUpdateSchema.parse(await request.json());
  const state = await getAppRepository().updateProfile(appUser.id, payload);
  return jsonOk({ state });
}
