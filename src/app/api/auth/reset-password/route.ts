import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { resolveRequestOrigin } from "@/lib/request-origin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/modules/auth";
import { getEmailProvider } from "@/modules/email";

const requestResetSchema = z.object({
  email: z.string().trim().email().max(160),
  locale: z.enum(["en", "hi", "mr"]).default("en"),
});

const updatePasswordSchema = z.object({
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = checkRateLimit(`auth:reset:ip:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many reset requests. Please try again later.",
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

  const parsed = requestResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", message: "Valid email required." },
      { status: 400 }
    );
  }

  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return NextResponse.json(
      {
        ok: false,
        code: "SUPABASE_NOT_CONFIGURED",
        message: "Supabase environment keys are not configured yet.",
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
  const redirectTo = `${origin}/${parsed.data.locale}/auth/reset-password`;
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });

  const emailProvider = getEmailProvider(env);
  await emailProvider
    .sendPasswordResetEmail({
      to: parsed.data.email,
      locale: parsed.data.locale,
      actionUrl: redirectTo,
    })
    .catch(() => null);

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = updatePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Password must be at least 8 characters.",
      },
      { status: 400 }
    );
  }

  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return NextResponse.json(
      {
        ok: false,
        code: "SUPABASE_NOT_CONFIGURED",
        message: "Supabase environment keys are not configured yet.",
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

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return NextResponse.json(
      { ok: false, code: "UPDATE_FAILED", message: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
