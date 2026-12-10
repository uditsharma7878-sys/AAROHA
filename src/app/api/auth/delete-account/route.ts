import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildAuditLogRecord } from "@/modules/audit";
import { getEmailProvider } from "@/modules/email";

const deleteAccountSchema = z.object({
  confirmation: z.literal("DELETE"),
  locale: z.enum(["en", "hi", "mr"]).default("en"),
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

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "CONFIRMATION_REQUIRED",
        message: 'Type "DELETE" to confirm account removal.',
      },
      { status: 400 }
    );
  }

  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      message: "Local preview wellness data cleared cleanly.",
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
      { ok: false, code: "UNAUTHENTICATED", message: "Sign in required." },
      { status: 401 }
    );
  }

  // Delete all personal wellness & AI companion data strictly scoped by user RLS policies
  await supabase.from("ai_chat_sessions").delete().eq("user_id", user.id);
  await supabase.from("ai_daily_quotas").delete().eq("user_id", user.id);
  await supabase.from("ai_memory_items").delete().eq("user_id", user.id);
  await supabase.from("journal_entries").delete().eq("user_id", user.id);
  await supabase.from("mood_entries").delete().eq("user_id", user.id);
  await supabase.from("daily_check_ins").delete().eq("user_id", user.id);
  await supabase.from("assessment_submissions").delete().eq("user_id", user.id);
  await supabase.from("consents").delete().eq("user_id", user.id);

  await supabase
    .from("profiles")
    .update({ account_status: "deleted" })
    .eq("id", user.id);

  const audit = buildAuditLogRecord({
    actorUserId: user.id,
    action: "account.deleted",
    resourceType: "profile",
    resourceId: user.id,
    metadata: { wipedTables: 8 },
  });
  await supabase.from("audit_logs").insert({
    actor_user_id: audit.actorUserId,
    action: audit.action,
    resource_type: audit.resourceType,
    resource_id: audit.resourceId,
    metadata: audit.metadata,
  });

  if (user.email) {
    const emailProvider = getEmailProvider(env);
    await emailProvider
      .sendAccountDeletionNotice({
        to: user.email,
        locale: parsed.data.locale,
      })
      .catch(() => null);
  }

  await supabase.auth.signOut({ scope: "global" });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    message:
      "Your personal wellness data and active sessions have been deleted.",
  });
}
