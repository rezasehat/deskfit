import { NextRequest, NextResponse } from "next/server";
import { getAppRepository } from "@/db/repositories";
import { readMockState } from "@/data/mock/store";
import { applyDemoUserCookie } from "@/lib/auth/demo";
import { validateRegisterInput } from "@/features/auth/service";
import { jsonError } from "@/app/api/_helpers";
import { isLiveMode } from "@/lib/runtime";

export async function POST(request: NextRequest) {
  if (isLiveMode()) {
    return jsonError("Demo auth tidak aktif di mode live.", 403);
  }

  const repository = getAppRepository();
  const payload = validateRegisterInput(await request.json());
  const existing = readMockState().profiles.find(
    (item) => item.email?.toLowerCase() === payload.email.toLowerCase(),
  );

  const appUser = await repository.syncUser({
    id: existing?.id ?? crypto.randomUUID(),
    email: payload.email.toLowerCase(),
    fullName: payload.name,
  });

  const state = await repository.getAppState(appUser.id);
  const response = NextResponse.json({ ok: true, state, appUser });
  return applyDemoUserCookie(response, appUser.id);
}
