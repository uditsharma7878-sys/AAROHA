import { buildAuditLogRecord } from "@/modules/audit";
import type { AdminActorContext } from "@/lib/supabase/admin-auth";
import { appendLocalAdminAuditLog } from "./local-preview-store";

/**
 * Persists a sanitized operational audit log entry for an admin action,
 * routing automatically to local preview store or Supabase Postgres.
 */
export async function recordAdminAudit(
  actor: AdminActorContext,
  input: {
    action: string;
    resourceType: string;
    resourceId?: string | null;
    reason?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  if (actor.mode === "local_preview" || !actor.supabase) {
    appendLocalAdminAuditLog({
      actorUserId: actor.userId,
      ...input,
    });
    return;
  }

  const sanitized = buildAuditLogRecord({
    actorUserId: actor.userId,
    ...input,
  });

  await actor.supabase.from("audit_logs").insert({
    actor_user_id: sanitized.actorUserId,
    action: sanitized.action,
    resource_type: sanitized.resourceType,
    resource_id: sanitized.resourceId,
    reason: sanitized.reason,
    metadata: sanitized.metadata,
  });
}
