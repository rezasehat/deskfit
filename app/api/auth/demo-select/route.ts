import { NextRequest, NextResponse } from "next/server";
import { applyDemoUserCookie, getDefaultDemoUserId } from "@/lib/auth/demo";
import { getAppRepository } from "@/db/repositories";
import { readMockState } from "@/data/mock/store";
import { validateDemoSelectionInput } from "@/features/auth/service";
import { jsonError } from "@/app/api/_helpers";
import { isLiveMode } from "@/lib/runtime";

export async function POST(request: NextRequest) {
  if (isLiveMode()) {
    return jsonError("Demo auth tidak aktif di mode live.", 403);
  }

  const repository = getAppRepository();
  const payload = await request.json().catch(() => ({}));
  const parsed = validateDemoSelectionInput({
    userId: payload.userId ?? getDefaultDemoUserId(),
  });

  const profile = readMockState().profiles.find((item) => item.id === parsed.userId);
  if (!profile) {
    return jsonError("Profil demo tidak ditemukan.", 404);
  }

  await repository.syncUser({
    id: profile.id,
    email: profile.email ?? `${profile.id}@demo.local`,
    fullName: profile.name,
  });

  const state = await repository.getAppState(profile.id);
  const response = NextResponse.json({ ok: true, state });
  return applyDemoUserCookie(response, profile.id);
}
