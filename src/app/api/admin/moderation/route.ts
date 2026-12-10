import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { getLocalAdminStore, type AdminModerationItem } from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";

const createReportSchema = z.object({
  targetType: z.enum([
    "community_post",
    "comment",
    "resource_feedback",
    "safety_report",
  ]),
  targetId: z.string().trim().min(1).max(120),
  reasonCategory: z.enum([
    "harassment",
    "misinformation",
    "self_harm_signal",
    "spam",
    "other",
  ]),
  summary: z.string().trim().min(4).max(500),
});

const resolveModerationSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["open", "under_review", "resolved", "dismissed"]),
  resolutionNote: z.string().trim().min(3).max(800),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.moderation.manage", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      items: getLocalAdminStore().moderationQueue,
    });
  }

  const { data, error } = await actor.supabase
    .from("moderation_queue")
    .select(
      "id, target_type, target_id, reason_category, summary, status, resolution_note, created_at, resolved_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const items: AdminModerationItem[] = (data ?? []).map((m) => ({
    id: m.id,
    targetType: m.target_type,
    targetId: m.target_id,
    reasonCategory: m.reason_category,
    summary: m.summary,
    status: m.status,
    resolutionNote: m.resolution_note,
    createdAt: m.created_at,
    resolvedAt: m.resolved_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", items });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("admin.moderation.manage", request);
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

  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Invalid moderation item payload.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const item: AdminModerationItem = {
      id: crypto.randomUUID(),
      ...parsed.data,
      status: "open",
      resolutionNote: "",
      createdAt: now,
      resolvedAt: null,
    };
    getLocalAdminStore().moderationQueue.unshift(item);
    await recordAdminAudit(actor, {
      action: "admin.moderation.logged",
      resourceType: "moderation_queue",
      resourceId: item.id,
      metadata: {
        reasonCategory: item.reasonCategory,
        targetType: item.targetType,
      },
    });
    return NextResponse.json(
      { ok: true, mode: "local_preview", item },
      { status: 201 }
    );
  }

  const { data, error } = await actor.supabase
    .from("moderation_queue")
    .insert({
      reporter_user_id: actor.userId,
      target_type: parsed.data.targetType,
      target_id: parsed.data.targetId,
      reason_category: parsed.data.reasonCategory,
      summary: parsed.data.summary,
      status: "open",
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "DB_ERROR",
        message: error?.message ?? "Insert failed.",
      },
      { status: 500 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.moderation.logged",
    resourceType: "moderation_queue",
    resourceId: data.id,
    metadata: {
      reasonCategory: data.reason_category,
      targetType: data.target_type,
    },
  });

  return NextResponse.json(
    { ok: true, mode: "supabase", item: data },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("admin.moderation.manage", request);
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

  const parsed = resolveModerationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid id, status, and resolutionNote required.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();
  const resolvedAt =
    parsed.data.status === "resolved" || parsed.data.status === "dismissed"
      ? now
      : null;

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    const target = store.moderationQueue.find((m) => m.id === parsed.data.id);
    if (!target) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Moderation item not found." },
        { status: 404 }
      );
    }
    target.status = parsed.data.status;
    target.resolutionNote = parsed.data.resolutionNote;
    target.resolvedAt = resolvedAt;

    await recordAdminAudit(actor, {
      action: "admin.moderation.updated",
      resourceType: "moderation_queue",
      resourceId: target.id,
      reason: parsed.data.resolutionNote,
      metadata: { status: target.status },
    });

    return NextResponse.json({ ok: true, mode: "local_preview", item: target });
  }

  const { data, error } = await actor.supabase
    .from("moderation_queue")
    .update({
      status: parsed.data.status,
      resolution_note: parsed.data.resolutionNote,
      resolved_by: actor.userId,
      resolved_at: resolvedAt,
    })
    .eq("id", parsed.data.id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "NOT_FOUND",
        message: error?.message ?? "Moderation item not found.",
      },
      { status: error ? 500 : 404 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.moderation.updated",
    resourceType: "moderation_queue",
    resourceId: data.id,
    reason: parsed.data.resolutionNote,
    metadata: { status: data.status },
  });

  return NextResponse.json({ ok: true, mode: "supabase", item: data });
}
