import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getEnv, isSupabaseConfigured } from "@/lib/env";

/**
 * Returns a server-scoped Supabase client wired to Next.js cookies when
 * Supabase configuration is present, or null during local unconfigured runs.
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: CookieOptions;
          }>
        ) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Ignore cookie writes when invoked from a read-only Server Component.
          }
        },
      },
    }
  );
}
