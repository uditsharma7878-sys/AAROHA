import { NextResponse } from "next/server";
import { z } from "zod";
import { reportSafeError } from "@/lib/error-tracking";
import { checkRateLimit } from "@/modules/auth";

const errorSchema = z.object({
  source: z
    .enum(["client-boundary", "server-action", "api"])
    .default("client-boundary"),
  message: z.string().trim().min(1).max(300),
  pathname: z.string().trim().max(200).optional(),
  code: z.string().trim().max(64).optional(),
  digest: z.string().trim().max(80).optional(),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = checkRateLimit(`err:report:ip:${ip}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = errorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  reportSafeError({
    source: parsed.data.source,
    message: parsed.data.message,
    ...(parsed.data.pathname ? { pathname: parsed.data.pathname } : {}),
    ...(parsed.data.code ? { code: parsed.data.code } : {}),
    ...(parsed.data.digest ? { digest: parsed.data.digest } : {}),
  });

  return NextResponse.json({ ok: true }, { status: 202 });
}
