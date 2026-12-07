import { NextResponse } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { getFeatureFlags } from "@/modules/feature-flags";

export async function GET() {
  const env = getEnv();
  return NextResponse.json(
    {
      status: "ok",
      app: env.NEXT_PUBLIC_APP_NAME,
      phase: 1,
      supabaseConfigured: isSupabaseConfigured(env),
      featureFlags: getFeatureFlags(env),
    },
    { status: 200 }
  );
}
