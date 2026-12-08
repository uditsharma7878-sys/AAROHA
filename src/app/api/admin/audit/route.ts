import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { getLocalAdminStore, type AdminAuditEntry } from "@/modules/admin";
import { sanitizeAuditMetadata } from "@/modules/audit";

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.audit.read", request);
  if (!guard.ok) return guard.response;

  const actionFilter =
    new URL(request.url).searchParams.get("action")?.trim().toLowerCase() ?? "";

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const logs = getLocalAdminStore().auditLogs.filter((entry) =>
      actionFilter ? entry.action.toLowerCase().includes(actionFilter) : true
    );
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      logs,
    });
  }

  let query = actor.supabase
    .from("audit_logs")
    .select(
      "id, actor_user_id, action, resource_type, resource_id, reason, metadata, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (actionFilter) {
    query = query.ilike("action", `%${actionFilter}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const logs: AdminAuditEntry[] = (data ?? []).map((row) => ({
    id: row.id,
    actorUserId: row.actor_user_id,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    reason: row.reason,
    metadata: sanitizeAuditMetadata(
      (row.metadata ?? {}) as Record<string, unknown>
    ),
    createdAt: row.created_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", logs });
}
