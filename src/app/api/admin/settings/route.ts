import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { getLocalAdminStore, type AdminPlatformSetting } from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";

const updateSettingSchema = z.object({
  key: z.enum([
    "crisis_banner_enforced",
    "registrations_open_18_plus",
    "ai_user_daily_quota",
    "ai_global_daily_quota",
  ]),
  valueJson: z.record(z.unknown()),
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
      settings: getLocalAdminStore().settings,
    });
  }

  const { data, error } = await actor.supabase
    .from("platform_settings")
    .select("key, value_json, description, updated_at")
    .order("key", { ascending: true });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const settings: AdminPlatformSetting[] = (data ?? []).map((s) => ({
    key: s.key,
    valueJson: (s.value_json ?? {}) as Record<string, unknown>,
    description: s.description,
    updatedAt: s.updated_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", settings });
}

export async function PATCH(request: Request) {
  // Settings mutations alter safety/quota posture: strictly super_admin (`admin.flags.manage`)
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

  const parsed = updateSettingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid setting key, valueJson, and reason required.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const { key, valueJson, reason } = parsed.data;

  // Safeguarding rule: crisis banner cannot be disabled silently
  if (key === "crisis_banner_enforced" && valueJson.enabled === false) {
    return NextResponse.json(
      {
        ok: false,
        code: "SAFETY_INVARIANT",
        message:
          "Crisis resources banner must stay enabled across all portals.",
      },
      { status: 400 }
    );
  }

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    const setting = store.settings.find((s) => s.key === key);
    if (!setting) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Setting not found." },
        { status: 404 }
      );
    }
    setting.valueJson = valueJson;
    setting.updatedAt = new Date().toISOString();

    await recordAdminAudit(actor, {
      action: "admin.setting.updated",
      resourceType: "platform_settings",
      resourceId: key,
      reason,
      metadata: { key, valueJson },
    });

    return NextResponse.json({ ok: true, mode: "local_preview", setting });
  }

  const { data, error } = await actor.supabase
    .from("platform_settings")
    .update({ value_json: valueJson, updated_by: actor.userId })
    .eq("key", key)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: error ? "FORBIDDEN" : "NOT_FOUND",
        message: error?.message ?? "Setting not found.",
      },
      { status: error ? 403 : 404 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.setting.updated",
    resourceType: "platform_settings",
    resourceId: key,
    reason,
    metadata: { key },
  });

  return NextResponse.json({ ok: true, mode: "supabase", setting: data });
}
