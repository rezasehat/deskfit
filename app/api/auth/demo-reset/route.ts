import { NextResponse } from "next/server";
import { resetMockRepositoryState } from "@/db/repositories/mock-repository";
import { applyDemoUserCookie, getDefaultDemoUserId } from "@/lib/auth/demo";
import { jsonError } from "@/app/api/_helpers";
import { isLiveMode } from "@/lib/runtime";

export async function POST() {
  if (isLiveMode()) {
    return jsonError("Demo auth tidak aktif di mode live.", 403);
  }

  const state = resetMockRepositoryState();
  const activeUserId = getDefaultDemoUserId() ?? state.profiles[0]?.id ?? null;
  const response = NextResponse.json({ ok: true, state: { ...state, activeUserId } });
  return applyDemoUserCookie(response, activeUserId);
}
