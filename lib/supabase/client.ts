"use client";

import { createBrowserClient } from "@supabase/ssr";
import { hasSupabaseEnv } from "@/lib/runtime";

export function createSupabaseBrowserClient() {
  if (!hasSupabaseEnv) return null;

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
  );
}
