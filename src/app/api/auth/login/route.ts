import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildAuditLogRecord } from "@/modules/audit";
import {
  checkRateLimit,
  clearAuthLock,
  getAuthLockStatus,
  recordFailedAuthAttempt,
  sanitizeNextPath,
} from "@/modules/auth";

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  next: z.string().optional(),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const ipLimit = checkRateLimit(`auth:login:ip:${ip}`, 15, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many sign-in attempts. Please wait a few minutes.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Enter a valid email and an 8+ character password.",
      },
      { status: 400 }
    );
  }

  const lock = getAuthLockStatus(parsed.data.email);
  if (lock.locked) {
    return NextResponse.json(
      {
        ok: false,
        code: "ACCOUNT_LOCKED",
        message: `Too many failed attempts. Please wait ${lock.retryAfterSeconds}s or reset your password.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(lock.retryAfterSeconds) },
      }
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

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const updatedLock = recordFailedAuthAttempt(parsed.data.email);
    return NextResponse.json(
      {
        ok: false,
        code: updatedLock.locked ? "ACCOUNT_LOCKED" : "INVALID_CREDENTIALS",
        message: updatedLock.locked
          ? "Too many failed attempts. Account temporarily locked for safety."
          : "Incorrect email or password, or email not verified yet.",
      },
      { status: updatedLock.locked ? 429 : 401 }
    );
  }

  clearAuthLock(parsed.data.email);

  const { data: profile } = await supabase
    .from("profiles")
    .select("account_status, is_18_plus_verified, preferred_locale")
    .eq("id", data.user.id)
    .maybeSingle();

  if (
    profile?.account_status === "suspended" ||
    profile?.account_status === "deleted"
  ) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.json(
      {
        ok: false,
        code: `ACCOUNT_${profile.account_status.toUpperCase()}`,
        message: `This account is currently ${profile.account_status}.`,
      },
      { status: 403 }
    );
  }

  const audit = buildAuditLogRecord({
    actorUserId: data.user.id,
    action: "auth.login",
    resourceType: "auth_session",
    resourceId: data.user.id,
    metadata: { method: "email_password" },
  });
  await supabase.from("audit_logs").insert({
    actor_user_id: audit.actorUserId,
    action: audit.action,
    resource_type: audit.resourceType,
    resource_id: audit.resourceId,
    metadata: audit.metadata,
  });

  const locale = profile?.preferred_locale ?? "en";
  const nextPath = profile?.is_18_plus_verified
    ? sanitizeNextPath(parsed.data.next, "/app")
    : "/onboarding";

  return NextResponse.json({
    ok: true,
    redirectTo: `/${locale}${nextPath}`,
  });
}
