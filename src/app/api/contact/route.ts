import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildAuditLogRecord } from "@/modules/audit";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  topic: z.enum([
    "general",
    "internship",
    "professional",
    "privacy",
    "feedback",
  ]),
  message: z.string().trim().min(10).max(2000),
  locale: z.enum(["en", "hi", "mr"]).default("en"),
  website: z.string().max(0).optional(), // Honeypot anti-spam field
});

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  const recent = (ipHits.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (isRateLimited(ip, Date.now())) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message: "Too many messages sent recently. Please try again later.",
      },
      { status: 429 }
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

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your contact form fields.",
        issues: parsed.error.flatten().fieldErrors,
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
        message:
          "Contact storage is awaiting Supabase configuration in this local environment.",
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

  const { error } = await supabase.from("contact_messages").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    topic: parsed.data.topic,
    message: parsed.data.message,
    locale: parsed.data.locale,
    status: "new",
  });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        code: "DB_ERROR",
        message: "Unable to save your message right now.",
      },
      { status: 500 }
    );
  }

  // Build sanitized operational audit record (excludes raw message text & email)
  buildAuditLogRecord({
    actorUserId: null,
    action: "contact.submitted",
    resourceType: "contact_messages",
    metadata: { topic: parsed.data.topic, locale: parsed.data.locale },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
