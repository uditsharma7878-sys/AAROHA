import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import {
  getLocalAdminStore,
  type AdminReviewApplication,
} from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";
import {
  FICTIONAL_SIMULATIONS,
  getLocalInternshipStore,
  INTERNSHIP_MODULES,
  pushLocalInternshipNotification,
} from "@/modules/internship";

const reviewDecisionSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["internship", "professional"]),
  status: z.enum(["in_review", "approved", "verified", "rejected"]),
  reviewNote: z.string().trim().min(3).max(800),
  batchCode: z.string().trim().max(40).optional().nullable(),
  mentorLabel: z.string().trim().max(120).optional().nullable(),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.reviews.decide", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    const internStore = getLocalInternshipStore();

    const enrichedInternshipApps: AdminReviewApplication[] =
      store.internshipApps.map((app) => {
        const internRecord = internStore.applications.find(
          (a) => a.id === app.id
        );
        const progress = internStore.moduleProgress.get(app.userId) ?? [];
        const assignments = internStore.assignments.filter(
          (a) => a.userId === app.userId
        );
        const simIds = new Set(
          internStore.simulationAttempts
            .filter((s) => s.userId === app.userId)
            .map((s) => s.simulationId)
        );
        return {
          ...app,
          batchCode: internRecord?.batchCode ?? app.batchCode ?? null,
          mentorLabel: internRecord?.mentorLabel ?? app.mentorLabel ?? null,
          documentPath: internRecord?.documentPath ?? app.documentPath ?? null,
          learningSummary: {
            completedModules: progress.filter((p) => p.readingCompleted).length,
            totalModules: INTERNSHIP_MODULES.length,
            passedQuizzes: progress.filter((p) => p.quizPassed).length,
            submittedAssignments: assignments.length,
            completedSimulations: simIds.size,
            totalSimulations: FICTIONAL_SIMULATIONS.length,
          },
        };
      });

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      applications: [...enrichedInternshipApps, ...store.professionalApps],
    });
  }

  const [{ data: internRows }, { data: proRows }] = await Promise.all([
    actor.supabase
      .from("internship_applications")
      .select(
        "id, user_id, applicant_name, institution, degree_program, year_of_study, statement_summary, status, review_note, batch_code, mentor_label, document_path, reviewed_at, created_at"
      )
      .order("created_at", { ascending: false }),
    actor.supabase
      .from("professional_applications")
      .select(
        "id, user_id, full_name, registration_council, license_reference, specialization, status, review_note, reviewed_at, created_at"
      )
      .order("created_at", { ascending: false }),
  ]);

  const studentUserIds = [
    ...new Set((internRows ?? []).map((r) => r.user_id)),
  ];

  const [progRes, assignRes, simRes] =
    studentUserIds.length > 0
      ? await Promise.all([
          actor.supabase
            .from("internship_module_progress")
            .select("user_id, reading_completed, quiz_passed")
            .in("user_id", studentUserIds),
          actor.supabase
            .from("internship_assignment_submissions")
            .select("user_id, module_id")
            .in("user_id", studentUserIds),
          actor.supabase
            .from("internship_simulation_attempts")
            .select("user_id, simulation_id")
            .in("user_id", studentUserIds),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

  const applications: AdminReviewApplication[] = [
    ...(internRows ?? []).map((r) => {
      const userProg = (progRes.data ?? []).filter(
        (p) => p.user_id === r.user_id
      );
      const userAssign = (assignRes.data ?? []).filter(
        (a) => a.user_id === r.user_id
      );
      const userSims = new Set(
        (simRes.data ?? [])
          .filter((s) => s.user_id === r.user_id)
          .map((s) => s.simulation_id)
      );

      return {
        id: r.id,
        kind: "internship" as const,
        userId: r.user_id,
        applicantName: r.applicant_name,
        organizationOrCouncil: r.institution,
        credentialOrProgram: `${r.degree_program} (${r.year_of_study ?? ""})`,
        summary: r.statement_summary,
        status: r.status,
        reviewNote: r.review_note,
        batchCode: r.batch_code ?? null,
        mentorLabel: r.mentor_label ?? null,
        documentPath: r.document_path ?? null,
        learningSummary: {
          completedModules: userProg.filter((p) => p.reading_completed).length,
          totalModules: INTERNSHIP_MODULES.length,
          passedQuizzes: userProg.filter((p) => p.quiz_passed).length,
          submittedAssignments: userAssign.length,
          completedSimulations: userSims.size,
          totalSimulations: FICTIONAL_SIMULATIONS.length,
        },
        reviewedAt: r.reviewed_at,
        createdAt: r.created_at,
      };
    }),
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

  const { id, kind, status, reviewNote, batchCode, mentorLabel } = parsed.data;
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

    if (kind === "internship") {
      const normalizedBatch = batchCode?.trim() || null;
      const normalizedMentor = mentorLabel?.trim() || null;
      item.batchCode = normalizedBatch;
      item.mentorLabel = normalizedMentor;

      const internApp = getLocalInternshipStore().applications.find(
        (a) => a.id === id
      );
      if (internApp) {
        internApp.status = status as typeof internApp.status;
        internApp.reviewNote = reviewNote;
        internApp.batchCode = normalizedBatch;
        internApp.mentorLabel = normalizedMentor;
        internApp.reviewedAt = now;
        internApp.updatedAt = now;
      }

      pushLocalInternshipNotification({
        userId: item.userId,
        applicationId: item.id,
        title: `Application status: ${status}`,
        body: [
          reviewNote,
          normalizedBatch ? `Batch: ${normalizedBatch}` : null,
          normalizedMentor ? `Mentor assignment: ${normalizedMentor}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
      });
    }

    await recordAdminAudit(actor, {
      action: `admin.review.${kind}`,
      resourceType: `${kind}_applications`,
      resourceId: id,
      reason: reviewNote,
      metadata: {
        status,
        batchCode: batchCode ?? null,
      },
    });

    return NextResponse.json({ ok: true, mode: "local_preview", item });
  }

  const table =
    kind === "internship"
      ? "internship_applications"
      : "professional_applications";

  const updatePayload: Record<string, unknown> = {
    status,
    review_note: reviewNote,
    reviewed_by: actor.userId,
    reviewed_at: now,
  };

  if (kind === "internship") {
    if (batchCode !== undefined) {
      updatePayload.batch_code = batchCode?.trim() || null;
    }
    if (mentorLabel !== undefined) {
      updatePayload.mentor_label = mentorLabel?.trim() || null;
    }
  }

  const { data, error } = await actor.supabase
    .from(table)
    .update(updatePayload)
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

  if (kind === "internship") {
    const batchText = data.batch_code ? `Batch: ${data.batch_code}` : null;
    const mentorText = data.mentor_label
      ? `Mentor: ${data.mentor_label}`
      : null;
    await actor.supabase.from("internship_notifications").insert({
      user_id: data.user_id,
      application_id: data.id,
      title: `Application status: ${status}`,
      body: [reviewNote, batchText, mentorText].filter(Boolean).join(" · "),
    });

    if (status === "approved") {
      const { data: studentRole } = await actor.supabase
        .from("roles")
        .select("id")
        .eq("key", "psychology_student")
        .maybeSingle();

      if (studentRole?.id) {
        await actor.supabase.from("user_roles").upsert(
          {
            user_id: data.user_id,
            role_id: studentRole.id,
            assigned_by: actor.userId,
          },
          { onConflict: "user_id,role_id" }
        );
        await actor.supabase
          .from("profiles")
          .update({ primary_role_key: "psychology_student" })
          .eq("id", data.user_id)
          .in("primary_role_key", ["adult_user", "internship_applicant"]);
      }
    }
  }

  await recordAdminAudit(actor, {
    action: `admin.review.${kind}`,
    resourceType: table,
    resourceId: id,
    reason: reviewNote,
    metadata: {
      status,
      batchCode: batchCode ?? null,
    },
  });

  return NextResponse.json({ ok: true, mode: "supabase", item: data });
}
