import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { getLocalAdminStore, type AdminAnnouncement } from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(4).max(1200),
  severity: z.enum(["info", "advisory", "maintenance"]),
  targetArea: z.enum(["all", "public", "app", "internship", "professional"]),
  active: z.boolean().default(true),
});

const patchAnnouncementSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean(),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.cms.manage", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      announcements: getLocalAdminStore().announcements,
    });
  }

  const { data, error } = await actor.supabase
    .from("platform_announcements")
    .select(
      "id, title, body, severity, target_area, active, created_at, expires_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const announcements: AdminAnnouncement[] = (data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    severity: a.severity,
    targetArea: a.target_area,
    active: a.active,
    createdAt: a.created_at,
    expiresAt: a.expires_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", announcements });
}

export async function POST(request: Request) {
  const guard = await requireAdminApiAccess("admin.cms.manage", request);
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

  const parsed = createAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Invalid announcement payload.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const item: AdminAnnouncement = {
      id: crypto.randomUUID(),
      ...parsed.data,
      createdAt: now,
      expiresAt: null,
    };
    getLocalAdminStore().announcements.unshift(item);
    await recordAdminAudit(actor, {
      action: "admin.announcement.created",
      resourceType: "platform_announcements",
      resourceId: item.id,
      metadata: {
        severity: item.severity,
        targetArea: item.targetArea,
        active: item.active,
      },
    });
    return NextResponse.json(
      { ok: true, mode: "local_preview", announcement: item },
      { status: 201 }
    );
  }

  const { data, error } = await actor.supabase
    .from("platform_announcements")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      severity: parsed.data.severity,
      target_area: parsed.data.targetArea,
      active: parsed.data.active,
      published_by: actor.userId,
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
    action: "admin.announcement.created",
    resourceType: "platform_announcements",
    resourceId: data.id,
    metadata: {
      severity: data.severity,
      targetArea: data.target_area,
      active: data.active,
    },
  });

  return NextResponse.json(
    { ok: true, mode: "supabase", announcement: data },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("admin.cms.manage", request);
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

  const parsed = patchAnnouncementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid id and active boolean required.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const item = getLocalAdminStore().announcements.find(
      (a) => a.id === parsed.data.id
    );
    if (!item) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Announcement not found." },
        { status: 404 }
      );
    }
    item.active = parsed.data.active;
    await recordAdminAudit(actor, {
      action: "admin.announcement.toggled",
      resourceType: "platform_announcements",
      resourceId: item.id,
      metadata: { active: item.active },
    });
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      announcement: item,
    });
  }

  const { data, error } = await actor.supabase
    .from("platform_announcements")
    .update({ active: parsed.data.active })
    .eq("id", parsed.data.id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "NOT_FOUND",
        message: error?.message ?? "Announcement not found.",
      },
      { status: error ? 500 : 404 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.announcement.toggled",
    resourceType: "platform_announcements",
    resourceId: data.id,
    metadata: { active: data.active },
  });

  return NextResponse.json({ ok: true, mode: "supabase", announcement: data });
}
