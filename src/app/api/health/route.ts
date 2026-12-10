import { NextResponse } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { getFeatureFlags } from "@/modules/feature-flags";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const env = getEnv();
  const configured = isSupabaseConfigured(env);
  const url = new URL(request.url);
  const deepCheck = url.searchParams.get("deep") === "1";

  let dbStatus: "ok" | "degraded" | "not_configured" = configured
    ? "ok"
    : "not_configured";

  if (deepCheck && configured) {
    try {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        dbStatus = "degraded";
      } else {
        const { error } = await supabase
          .from("feature_flags")
          .select("key")
          .limit(1);
        if (error) {
          dbStatus = "degraded";
        }
      }
    } catch {
      dbStatus = "degraded";
    }
  }

  const healthy = !deepCheck || dbStatus !== "degraded";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      app: env.NEXT_PUBLIC_APP_NAME,
      timestamp: new Date().toISOString(),
      supabaseConfigured: configured,
      dbStatus,
      featureFlags: getFeatureFlags(env),
    },
    { status: healthy ? 200 : 503 }
  );
}
