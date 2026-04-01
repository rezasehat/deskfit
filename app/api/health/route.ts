import { NextResponse } from "next/server";
import { getAppMode, hasNeonEnv, hasSupabaseEnv } from "@/lib/runtime";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "deskfit-coach",
    mode: getAppMode(),
    services: {
      supabaseAuth: hasSupabaseEnv,
      neonDb: hasNeonEnv,
    },
    timestamp: new Date().toISOString(),
  });
}
