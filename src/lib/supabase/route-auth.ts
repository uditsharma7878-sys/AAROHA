import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type RouteSessionResult =
  | { kind: "local_preview" }
  | { kind: "unauthenticated"; response: NextResponse }
  | { kind: "authenticated"; supabase: SupabaseClient; user: User };

/**
 * Shared server-side authentication helper for /api/app/* route handlers.
 * Strictly requires a verified active 18+ session when Supabase is configured.
 */
export async function requireAppSession(): Promise<RouteSessionResult> {
  if (!isSupabaseConfigured(getEnv())) {
    return { kind: "local_preview" };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { kind: "local_preview" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      kind: "unauthenticated",
      response: NextResponse.json(
        { ok: false, code: "UNAUTHENTICATED", message: "Sign in required." },
        { status: 401 }
      ),
    };
  }

  return { kind: "authenticated", supabase, user };
}
