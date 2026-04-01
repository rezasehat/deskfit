import { NextRequest, NextResponse } from "next/server";
import { getAppRepository } from "@/db/repositories";
import { readMockState } from "@/data/mock/store";
import { applyDemoUserCookie } from "@/lib/auth/demo";
import { validateDemoLoginInput } from "@/features/auth/service";
import { jsonError } from "@/app/api/_helpers";
import { isLiveMode } from "@/lib/runtime";

export async function POST(request: NextRequest) {
  if (isLiveMode()) {
    return jsonError("Demo auth tidak aktif di mode live.", 403);
  }

  const repository = getAppRepository();
  const payload = validateDemoLoginInput(await request.json());
  const profile = readMockState().profiles.find(
    (item) => item.email?.toLowerCase() === payload.email.toLowerCase(),
  );

  if (!profile) {
    return jsonError("Email belum ditemukan di mode demo.", 404);
  }

  await repository.syncUser({
    id: profile.id,
    email: profile.email ?? payload.email,
    fullName: profile.name,
  });

  const state = await repository.getAppState(profile.id);
  const response = NextResponse.json({ ok: true, state });
  return applyDemoUserCookie(response, profile.id);
}
