import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import {
  getLocalAdminStore,
  type AdminReviewApplication,
} from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";

const reviewDecisionSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["internship", "professional"]),
  status: z.enum(["in_review", "approved", "verified", "rejected"]),
  reviewNote: z.string().trim().min(3).max(800),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.reviews.decide", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      applications: [...store.internshipApps, ...store.professionalApps],
    });
  }

  const [{ data: internRows }, { data: proRows }] = await Promise.all([
    actor.supabase
      .from("internship_applications")
      .select(
        "id, user_id, applicant_name, institution, degree_program, statement_summary, status, review_note, reviewed_at, created_at"
      )
      .order("created_at", { ascending: false }),
    actor.supabase
      .from("professional_applications")
      .select(
        "id, user_id, full_name, registration_council, license_reference, specialization, status, review_note, reviewed_at, created_at"
      )
      .order("created_at", { ascending: false }),
  ]);

  const applications: AdminReviewApplication[] = [
    ...(internRows ?? []).map((r) => ({
      id: r.id,
      kind: "internship" as const,
      userId: r.user_id,
      applicantName: r.applicant_name,
      organizationOrCouncil: r.institution,
      credentialOrProgram: r.degree_program,
      summary: r.statement_summary,
      status: r.status,
      reviewNote: r.review_note,
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
    })),
    ...(proRows ?? []).map((r) => ({
      id: r.id,
      kind: "professional" as const,
      userId: r.user_id,
      applicantName: r.full_name,
      organizationOrCouncil: r.registration_council,
      credentialOrProgram: r.license_reference,
      summary: r.specialization,
      status: r.status,
      reviewNote: r.review_note,
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
    })),
  ];

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    applications,
  });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("admin.reviews.decide", request);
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

  const parsed = reviewDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Valid review decision payload required.",
      },
      { status: 400 }
    );
  }

  const { id, kind, status, reviewNote } = parsed.data;
  if (kind === "internship" && status === "verified") {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Internship status cannot be set to verified.",
      },
      { status: 400 }
    );
  }
  if (kind === "professional" && status === "approved") {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          "Professional applications must use 'verified', not 'approved'.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    const list =
      kind === "internship" ? store.internshipApps : store.professionalApps;
    const item = list.find((a) => a.id === id);
    if (!item) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "Application not found." },
        { status: 404 }
      );
    }
    item.status = status;
    item.reviewNote = reviewNote;
    item.reviewedAt = now;

    await recordAdminAudit(actor, {
      action: `admin.review.${kind}`,
      resourceType: `${kind}_applications`,
      resourceId: id,
      reason: reviewNote,
      metadata: { status },
    });

    return NextResponse.json({ ok: true, mode: "local_preview", item });
  }

  const table =
    kind === "internship"
      ? "internship_applications"
      : "professional_applications";

  const { data, error } = await actor.supabase
    .from(table)
    .update({
      status,
      review_note: reviewNote,
      reviewed_by: actor.userId,
      reviewed_at: now,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      {
        ok: false,
        code: error ? "DB_ERROR" : "NOT_FOUND",
        message: error?.message ?? "Application not found.",
      },
      { status: error ? 500 : 404 }
    );
  }

  await recordAdminAudit(actor, {
    action: `admin.review.${kind}`,
    resourceType: table,
    resourceId: id,
    reason: reviewNote,
    metadata: { status },
  });

  return NextResponse.json({ ok: true, mode: "supabase", item: data });
}
