import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import {
  getLocalAdminStore,
  type BreakGlassEventRecord,
} from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";

const breakGlassSchema = z.object({
  targetUserId: z.string().uuid().nullable().optional(),
  scope: z.enum([
    "imminent_life_safety",
    "legal_court_order",
    "regulatory_mandate",
  ]),
  referenceTicket: z.string().trim().min(4).max(120),
  justification: z.string().trim().min(20).max(1500),
  durationMinutes: z.number().int().min(15).max(240).default(60),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.audit.read", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      events: getLocalAdminStore().breakGlassEvents,
    });
  }

  const { data, error } = await actor.supabase
    .from("break_glass_events")
    .select(
      "id, invoked_by_user_id, target_user_id, scope, reference_ticket, justification, expires_at, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const events: BreakGlassEventRecord[] = (data ?? []).map((e) => ({
    id: e.id,
    invokedByUserId: e.invoked_by_user_id,
    targetUserId: e.target_user_id,
    scope: e.scope,
    referenceTicket: e.reference_ticket,
    justification: e.justification,
    expiresAt: e.expires_at,
    createdAt: e.created_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", events });
}

export async function POST(request: Request) {
  // Strictly super_admin exclusive (`admin.break_glass.invoke`)
  const guard = await requireAdminApiAccess(
    "admin.break_glass.invoke",
    request
  );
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

  const parsed = breakGlassSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          "Safeguarding invocation requires valid scope, ticket reference (>= 4 chars), and detailed justification (>= 20 chars).",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + parsed.data.durationMinutes * 60_000
  ).toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const event: BreakGlassEventRecord = {
      id: crypto.randomUUID(),
      invokedByUserId: actor.userId,
      targetUserId: parsed.data.targetUserId ?? null,
      scope: parsed.data.scope,
      referenceTicket: parsed.data.referenceTicket,
      justification: parsed.data.justification,
      expiresAt,
      createdAt: now.toISOString(),
    };
    getLocalAdminStore().breakGlassEvents.unshift(event);
    await recordAdminAudit(actor, {
      action: "admin.break_glass.invoked",
      resourceType: "break_glass_events",
      resourceId: event.id,
      reason: parsed.data.referenceTicket,
      metadata: {
        scope: event.scope,
        targetUserId: event.targetUserId,
        durationMinutes: parsed.data.durationMinutes,
        expiresAt,
      },
    });
    return NextResponse.json(
      { ok: true, mode: "local_preview", event },
      { status: 201 }
    );
  }

  const { data, error } = await actor.supabase
    .from("break_glass_events")
    .insert({
      invoked_by_user_id: actor.userId,
      target_user_id: parsed.data.targetUserId ?? null,
      scope: parsed.data.scope,
      reference_ticket: parsed.data.referenceTicket,
      justification: parsed.data.justification,
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "FORBIDDEN",
        message: error?.message ?? "Break-glass blocked.",
      },
      { status: 403 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.break_glass.invoked",
    resourceType: "break_glass_events",
    resourceId: data.id,
    reason: parsed.data.referenceTicket,
    metadata: {
      scope: data.scope,
      targetUserId: data.target_user_id,
      durationMinutes: parsed.data.durationMinutes,
      expiresAt,
    },
  });

  return NextResponse.json(
    { ok: true, mode: "supabase", event: data },
    { status: 201 }
  );
}
