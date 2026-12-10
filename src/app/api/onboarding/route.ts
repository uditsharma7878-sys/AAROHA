import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildAuditLogRecord } from "@/modules/audit";
import { evaluateLaunchAgeEligibility } from "@/modules/auth";

const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  preferredLocale: z.enum(["en", "hi", "mr"]),
  birthYear: z.coerce.number().int().min(1900).max(new Date().getFullYear()),
  confirmed18Plus: z.boolean(),
  acceptTerms: z.boolean().refine((v) => v === true),
  acceptPrivacy: z.boolean().refine((v) => v === true),
  acceptNonClinical: z.boolean().refine((v) => v === true),
  aiMemoryOptIn: z.boolean().default(false),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please complete all required onboarding steps.",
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
          "AAROH is strictly 18+ at launch. Crisis resources remain free for everyone.",
      },
      { status: 403 }
    );
  }

  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      redirectTo: `/${parsed.data.preferredLocale}/app`,
      profile: {
        displayName: parsed.data.displayName,
        preferredLocale: parsed.data.preferredLocale,
        aiMemoryOptIn: parsed.data.aiMemoryOptIn,
      },
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        code: "SUPABASE_NOT_CONFIGURED",
        message: "Client unavailable.",
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHENTICATED", message: "Sign in first." },
      { status: 401 }
    );
  }

  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      display_name: parsed.data.displayName,
      preferred_locale: parsed.data.preferredLocale,
      age_group: "adult_18_plus",
      is_18_plus_verified: true,
      primary_role_key: "adult_user",
      account_status: "active",
    },
    { onConflict: "id" }
  );

  if (profileError) {
    return NextResponse.json(
      { ok: false, code: "PROFILE_ERROR", message: profileError.message },
      { status: 500 }
    );
  }

  // Assign default adult_user role if not already present
  const { data: adultRole } = await supabase
    .from("roles")
    .select("id")
    .eq("key", "adult_user")
    .maybeSingle();

  if (adultRole?.id) {
    await supabase
      .from("user_roles")
      .upsert(
        { user_id: user.id, role_id: adultRole.id },
        { onConflict: "user_id,role_id" }
      );
  }

  // Persist explicit DPDP consent records
  const consentRows = [
    {
      user_id: user.id,
      consent_type: "terms_18_plus",
      consent_version: "2026-12-v1",
      granted: true,
    },
    {
      user_id: user.id,
      consent_type: "privacy_policy",
      consent_version: "2026-12-v1",
      granted: true,
    },
    {
      user_id: user.id,
      consent_type: "non_clinical_disclaimer",
      consent_version: "2026-12-v1",
      granted: true,
    },
    {
      user_id: user.id,
      consent_type: "ai_memory_opt_in",
      consent_version: "2026-12-v1",
      granted: parsed.data.aiMemoryOptIn,
    },
  ];
  await supabase.from("consents").insert(consentRows);

  const audit = buildAuditLogRecord({
    actorUserId: user.id,
    action: "onboarding.completed",
    resourceType: "profile",
    resourceId: user.id,
    metadata: { locale: parsed.data.preferredLocale },
  });
  await supabase.from("audit_logs").insert({
    actor_user_id: audit.actorUserId,
    action: audit.action,
    resource_type: audit.resourceType,
    resource_id: audit.resourceId,
    metadata: audit.metadata,
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    redirectTo: `/${parsed.data.preferredLocale}/app`,
  });
}
