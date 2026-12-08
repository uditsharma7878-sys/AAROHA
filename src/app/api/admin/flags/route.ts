import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import {
  getLocalAdminStore,
  type AdminFeatureFlagRecord,
} from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";
import { FEATURE_FLAG_KEYS } from "@/modules/feature-flags";
import {
  canProfessionalProvideServices,
  getLocalProfessionalStore,
} from "@/modules/professional";

const toggleFlagSchema = z.object({
  key: z.enum(FEATURE_FLAG_KEYS),
  enabled: z.boolean(),
  reason: z.string().trim().min(4).max(300),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.access", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      flags: Object.values(getLocalAdminStore().featureFlags),
    });
  }

  const { data, error } = await actor.supabase
    .from("feature_flags")
    .select("key, enabled, description, updated_at")
    .order("key", { ascending: true });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const flags: AdminFeatureFlagRecord[] = (data ?? []).map((f) => ({
    key: f.key,
    enabled: f.enabled,
    description: f.description,
    updatedAt: f.updated_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", flags });
}

export async function PATCH(request: Request) {
  // Strictly super_admin only (`admin.flags.manage`)
  const guard = await requireAdminApiAccess("admin.flags.manage", request);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = toggleFlagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid key, enabled boolean, and reason required.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const { key, enabled, reason } = parsed.data;

  if (actor.mode === "local_preview" || !actor.supabase) {
    if (key === "appointments" && enabled) {
      const approvedCount = getLocalProfessionalStore().profiles.filter((p) =>
        canProfessionalProvideServices(p)
      ).length;
      if (approvedCount === 0) {
        return NextResponse.json(
          {
            ok: false,
            code: "NO_APPROVED_PROFESSIONALS",
            message:
              "Cannot enable appointments until at least one approved professional exists.",
          },
          { status: 409 }
        );
      }
    }

    const flag = getLocalAdminStore().featureFlags[key];
    flag.enabled = enabled;
    flag.updatedAt = new Date().toISOString();

    await recordAdminAudit(actor, {
      action: "admin.feature_flag.updated",
      resourceType: "feature_flags",
      resourceId: key,
      reason,
      metadata: { key, enabled },
    });

    return NextResponse.json({ ok: true, mode: "local_preview", flag });
  }

  if (key === "appointments" && enabled) {
    const { count } = await actor.supabase
      .from("professional_profiles")
      .select("*", { count: "exact", head: true })
      .eq("verification_status", "approved")
      .eq("is_publicly_listed", true);

    if ((count ?? 0) === 0) {
      return NextResponse.json(
        {
          ok: false,
          code: "NO_APPROVED_PROFESSIONALS",
          message:
            "Cannot enable appointments until at least one approved professional exists.",
        },
        { status: 409 }
      );
    }
  }

  const { data, error } = await actor.supabase
    .from("feature_flags")
    .update({ enabled, updated_by: actor.userId })
    .eq("key", key)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: error ? "FORBIDDEN" : "NOT_FOUND",
        message: error?.message ?? "Flag not found.",
      },
      { status: error ? 403 : 404 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.feature_flag.updated",
    resourceType: "feature_flags",
    resourceId: key,
    reason,
    metadata: { key, enabled },
  });

  return NextResponse.json({ ok: true, mode: "supabase", flag: data });
}
