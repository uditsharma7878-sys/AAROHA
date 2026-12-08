import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildAuditLogRecord } from "@/modules/audit";

const logoutSchema = z
  .object({
    scope: z.enum(["local", "global"]).default("global"),
  })
  .optional();

export async function POST(request: Request) {
  let raw: unknown = {};
  try {
    raw = await request.json();
  } catch {
    raw = {};
  }

  const parsed = logoutSchema.safeParse(raw);
  const scope = parsed.success && parsed.data ? parsed.data.scope : "global";

  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      scope,
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, scope });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const audit = buildAuditLogRecord({
      actorUserId: user.id,
      action: scope === "global" ? "auth.logout_everywhere" : "auth.logout",
      resourceType: "auth_session",
      resourceId: user.id,
      metadata: { scope },
    });
    await supabase.from("audit_logs").insert({
      actor_user_id: audit.actorUserId,
      action: audit.action,
      resource_type: audit.resourceType,
      resource_id: audit.resourceId,
      metadata: audit.metadata,
    });
  }

  await supabase.auth.signOut({ scope });
  return NextResponse.json({ ok: true, scope });
}
