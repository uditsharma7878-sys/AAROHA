import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getEnv, isSupabaseConfigured } from "@/lib/env";

/**
 * Returns a browser Supabase client when public env configuration exists,
 * or null in unconfigured local Phase 1 development.
 */
export function createBrowserSupabaseClient(): SupabaseClient | null {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return null;
  }

  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
