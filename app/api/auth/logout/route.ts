import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { applyDemoUserCookie } from "@/lib/auth/demo";
import { isLiveMode } from "@/lib/runtime";

export async function POST() {
  if (isLiveMode()) {
    const supabase = await createSupabaseServerClient();
    await supabase?.auth.signOut();
  }

  const response = NextResponse.json({ ok: true });
  return applyDemoUserCookie(response, null);
}
