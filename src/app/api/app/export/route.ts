import { NextResponse } from "next/server";
import { requireAppSession } from "@/lib/supabase/route-auth";
import { buildAuditLogRecord } from "@/modules/audit";

export async function GET() {
  const session = await requireAppSession();
  if (session.kind === "unauthenticated") return session.response;

  if (session.kind === "local_preview") {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: "local_preview",
      note: "Connect Supabase in .env.local to export persistent database records.",
    };
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition":
          'attachment; filename="aaroh-wellness-export.json"',
      },
    });
  }

  const [profile, consents, checkIns, moods, journals, assessments, memory] =
    await Promise.all([
      session.supabase
        .from("profiles")
        .select(
          "id, display_name, preferred_locale, age_group, account_status, created_at"
        )
        .eq("id", session.user.id)
        .maybeSingle(),
      session.supabase
        .from("consents")
        .select("consent_type, consent_version, granted, granted_at")
        .eq("user_id", session.user.id),
      session.supabase
        .from("daily_check_ins")
        .select("*")
        .eq("user_id", session.user.id),
      session.supabase
        .from("mood_entries")
        .select("*")
        .eq("user_id", session.user.id),
      session.supabase
        .from("journal_entries")
        .select("*")
        .eq("user_id", session.user.id),
      session.supabase
        .from("assessment_submissions")
        .select("*")
        .eq("user_id", session.user.id),
      session.supabase
        .from("ai_memory_items")
        .select("*")
        .eq("user_id", session.user.id),
    ]);

  const audit = buildAuditLogRecord({
    actorUserId: session.user.id,
    action: "wellness.data_exported",
    resourceType: "profile",
    resourceId: session.user.id,
  });
  await session.supabase.from("audit_logs").insert({
    actor_user_id: audit.actorUserId,
    action: audit.action,
    resource_type: audit.resourceType,
    resource_id: audit.resourceId,
    metadata: audit.metadata,
  });

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    profile: profile.data,
    consents: consents.data ?? [],
    dailyCheckIns: checkIns.data ?? [],
    moodEntries: moods.data ?? [],
    journalEntries: journals.data ?? [],
    assessmentSubmissions: assessments.data ?? [],
    aiMemoryItems: memory.data ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition":
        'attachment; filename="aaroh-wellness-export.json"',
    },
  });
}
