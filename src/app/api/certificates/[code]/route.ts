import { NextResponse } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/modules/auth";
import {
  CERTIFICATE_NON_ACCREDITATION_NOTICE,
  getLocalInternshipStore,
} from "@/modules/internship";

const CERT_CODE_PATTERN = /^AAROH-INT-[0-9]{4}-[A-Z0-9]{6}$/;

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = checkRateLimit(`cert:verify:ip:${ip}`, 30, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        verified: false,
        code: "RATE_LIMITED",
        message: "Too many verification lookups. Please try again shortly.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const { code } = await context.params;
  const normalized = decodeURIComponent(code).trim().toUpperCase();

  if (!CERT_CODE_PATTERN.test(normalized)) {
    return NextResponse.json(
      {
        ok: false,
        verified: false,
        code: "INVALID_CERTIFICATE_CODE",
        message: "Certificate code does not match AAROH-INT-YYYY-XXXXXX format.",
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured(getEnv())) {
    const match = getLocalInternshipStore().certificates.find(
      (c) => c.certificateCode.toUpperCase() === normalized
    );
    if (!match) {
      return NextResponse.json(
        {
          ok: false,
          verified: false,
          code: "NOT_FOUND",
          message: "No certificate found for this verification code.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      verified: !match.revokedAt,
      certificate: {
        certificateCode: match.certificateCode,
        recipientName: match.recipientName,
        programTitle: match.programTitle,
        batchCode: match.batchCode,
        issuedAt: match.issuedAt,
        revokedAt: match.revokedAt,
        nonAccreditationNotice:
          match.nonAccreditationNotice || CERTIFICATE_NON_ACCREDITATION_NOTICE,
      },
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, verified: false, code: "DB_UNAVAILABLE" },
      { status: 503 }
    );
  }

  const { data, error } = await supabase.rpc("verify_internship_certificate", {
    p_code: normalized,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, verified: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return NextResponse.json(
      {
        ok: false,
        verified: false,
        code: "NOT_FOUND",
        message: "No certificate found for this verification code.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    verified: !row.revoked_at,
    certificate: {
      certificateCode: row.certificate_code,
      recipientName: row.recipient_name,
      programTitle: row.program_title,
      batchCode: row.batch_code,
      issuedAt: row.issued_at,
      revokedAt: row.revoked_at,
      nonAccreditationNotice:
        row.non_accreditation_notice || CERTIFICATE_NON_ACCREDITATION_NOTICE,
    },
  });
}
