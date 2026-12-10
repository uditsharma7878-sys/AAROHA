import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import { getLocalAdminStore, type AdminCmsResource } from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";

const cmsCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  locale: z.enum(["en", "hi", "mr"]),
  category: z.enum(["stress", "sleep", "mindfulness", "boundaries", "study"]),
  durationMinutes: z.number().int().min(1).max(60),
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(2).max(500),
  body: z.string().trim().min(10).max(8000),
  published: z.boolean().default(true),
});

const cmsUpdateSchema = z.object({
  id: z.string().min(2),
  published: z.boolean().optional(),
  title: z.string().trim().min(2).max(160).optional(),
  summary: z.string().trim().min(2).max(500).optional(),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.cms.manage", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      resources: getLocalAdminStore().cmsResources,
    });
  }

  const { data, error } = await actor.supabase
    .from("wellness_resources")
    .select(
      "id, slug, locale, category, duration_minutes, title, summary, body, published, updated_at"
    )
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const resources: AdminCmsResource[] = (data ?? []).map((r) => ({
    id: r.id,
    slug: r.slug,
    locale: r.locale,
    category: r.category,
    durationMinutes: r.duration_minutes,
    title: r.title,
    summary: r.summary,
    body: r.body,
    published: r.published,
    updatedAt: r.updated_at,
  }));

  return NextResponse.json({ ok: true, mode: "supabase", resources });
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

  const parsed = cmsCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Invalid CMS resource payload.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const item: AdminCmsResource = {
      id: crypto.randomUUID(),
      ...parsed.data,
      updatedAt: now,
    };
    getLocalAdminStore().cmsResources.unshift(item);
    await recordAdminAudit(actor, {
      action: "admin.cms.created",
      resourceType: "wellness_resources",
      resourceId: item.id,
      metadata: {
        slug: item.slug,
        locale: item.locale,
        published: item.published,
      },
    });
    return NextResponse.json(
      { ok: true, mode: "local_preview", resource: item },
      { status: 201 }
    );
  }

  const { data, error } = await actor.supabase
    .from("wellness_resources")
    .insert({
      slug: parsed.data.slug,
      locale: parsed.data.locale,
      category: parsed.data.category,
      duration_minutes: parsed.data.durationMinutes,
      title: parsed.data.title,
      summary: parsed.data.summary,
      body: parsed.data.body,
      published: parsed.data.published,
      created_by: actor.userId,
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
    action: "admin.cms.created",
    resourceType: "wellness_resources",
    resourceId: data.id,
    metadata: {
      slug: data.slug,
      locale: data.locale,
      published: data.published,
    },
  });

  return NextResponse.json(
    { ok: true, mode: "supabase", resource: data },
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

  const parsed = cmsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid resource id and updates required.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const { id, published, title, summary } = parsed.data;

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    const target = store.cmsResources.find((r) => r.id === id);
    if (!target) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Resource not found." },
        { status: 404 }
      );
    }
    if (typeof published === "boolean") target.published = published;
    if (title) target.title = title;
    if (summary) target.summary = summary;
    target.updatedAt = new Date().toISOString();

    await recordAdminAudit(actor, {
      action: "admin.cms.updated",
      resourceType: "wellness_resources",
      resourceId: id,
      metadata: { published: target.published },
    });

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      resource: target,
    });
  }

  const patch: Record<string, unknown> = {};
  if (typeof published === "boolean") patch.published = published;
  if (title) patch.title = title;
  if (summary) patch.summary = summary;

  const { data, error } = await actor.supabase
    .from("wellness_resources")
    .update(patch)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: "NOT_FOUND",
        message: error?.message ?? "Resource not found.",
      },
      { status: error ? 500 : 404 }
    );
  }

  await recordAdminAudit(actor, {
    action: "admin.cms.updated",
    resourceType: "wellness_resources",
    resourceId: id,
    metadata: { published: data.published },
  });

  return NextResponse.json({ ok: true, mode: "supabase", resource: data });
}
