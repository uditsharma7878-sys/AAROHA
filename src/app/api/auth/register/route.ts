import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { resolveRequestOrigin } from "@/lib/request-origin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { checkRateLimit, evaluateLaunchAgeEligibility } from "@/modules/auth";
import { getEmailProvider } from "@/modules/email";

const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  birthYear: z.coerce.number().int().min(1900).max(new Date().getFullYear()),
  confirmed18Plus: z.boolean(),
  acceptedConsents: z.boolean().refine((v) => v === true),
  aiMemoryOptIn: z.boolean().optional().default(false),
  locale: z.enum(["en", "hi", "mr"]).default("en"),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = checkRateLimit(`auth:register:ip:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many sign-up attempts. Please try again shortly.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please complete all registration fields accurately.",
      },
      { status: 400 }
    );
  }

  const eligibility = evaluateLaunchAgeEligibility(
    parsed.data.birthYear,
    parsed.data.confirmed18Plus
  );
  if (!eligibility.eligible) {
    return NextResponse.json(
      {
        ok: false,
        code: "UNDER_18_NOT_ELIGIBLE",
        ageGroup: eligibility.ageGroup,
        message:
          "AAROH is strictly 18+ at launch while youth tiers remain disabled.",
      },
      { status: 403 }
    );
  }

  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return NextResponse.json(
      {
        ok: false,
        code: "SUPABASE_NOT_CONFIGURED",
        message:
          "Supabase environment keys are not configured yet in this local preview.",
      },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        code: "SUPABASE_NOT_CONFIGURED",
        message: "Supabase client unavailable.",
      },
      { status: 503 }
    );
  }

  const origin = resolveRequestOrigin(request, env.NEXT_PUBLIC_APP_URL);
  const callbackUrl = `${origin}/api/auth/callback`;
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl,
      data: {
        display_name: parsed.data.displayName,
        preferred_locale: parsed.data.locale,
        age_group: "adult_18_plus",
        is_18_plus_verified: true,
        ai_memory_opt_in: parsed.data.aiMemoryOptIn,
      },
    },
  });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        code: "REGISTRATION_FAILED",
        message: error.message,
      },
      { status: 400 }
    );
  }

  const emailProvider = getEmailProvider(env);
  await emailProvider
    .sendVerificationEmail({
      to: parsed.data.email,
      locale: parsed.data.locale,
      actionUrl: callbackUrl,
    })
    .catch(() => null);

  return NextResponse.json({
    ok: true,
    code: "VERIFICATION_SENT",
  });
}
