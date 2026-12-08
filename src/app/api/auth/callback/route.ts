import { NextResponse } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/modules/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextPath = sanitizeNextPath(url.searchParams.get("next"), "/app");
  const type = url.searchParams.get("type");
  const origin = url.origin;

  if (!isSupabaseConfigured(getEnv())) {
    return NextResponse.redirect(new URL("/en/auth/login", origin));
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase || !code) {
    return NextResponse.redirect(new URL("/en/auth/login", origin));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      new URL("/en/auth/login?error=callback_failed", origin)
    );
  }

  if (type === "recovery") {
    return NextResponse.redirect(new URL("/en/auth/reset-password", origin));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/en/auth/login", origin));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_18_plus_verified, preferred_locale, account_status")
    .eq("id", user.id)
    .maybeSingle();

  const locale = profile?.preferred_locale ?? "en";

  if (
    profile?.account_status === "suspended" ||
    profile?.account_status === "deleted"
  ) {
    await supabase.auth.signOut({ scope: "global" });
    return NextResponse.redirect(
      new URL(
        `/${locale}/auth/login?error=account_${profile.account_status}`,
        origin
      )
    );
  }

  if (!profile?.is_18_plus_verified) {
    return NextResponse.redirect(new URL(`/${locale}/onboarding`, origin));
  }

  return NextResponse.redirect(new URL(`/${locale}${nextPath}`, origin));
}
