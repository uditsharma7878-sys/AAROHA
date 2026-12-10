import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import { getFeatureFlags } from "@/modules/feature-flags";
import {
  CERTIFICATE_NON_ACCREDITATION_NOTICE,
  evaluateCertificateEligibility,
  generateInternshipCertificateCode,
  getLocalInternshipStore,
  INTERNSHIP_PROGRAM_TITLE,
  type AssignmentSubmissionRecord,
  type InternshipCertificateRecord,
  type ModuleProgressRecord,
  type SimulationAttemptRecord,
} from "@/modules/internship";

async function loadLearnerCertificateState(actor: {
  mode: "supabase" | "local_preview";
  userId: string;
  roles: string[];
  supabase?: Awaited<
    ReturnType<typeof import("@/lib/supabase/server").createServerSupabaseClient>
  >;
}) {
  const envFlags = getFeatureFlags(getEnv());

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const adminStore = getLocalAdminStore();
    const flagEnabled = adminStore.featureFlags.certificates.enabled;
    const app = store.applications.find((a) => a.userId === actor.userId) ?? null;
    const progress = store.moduleProgress.get(actor.userId) ?? [];
    const assignments = store.assignments.filter(
      (a) => a.userId === actor.userId
    );
    const simulations = store.simulationAttempts.filter(
      (s) => s.userId === actor.userId
    );
    const certificate =
      store.certificates.find((c) => c.userId === actor.userId) ?? null;

    const applicationApproved =
      app?.status === "approved" || actor.roles.includes("psychology_student");

    const eligibility = evaluateCertificateEligibility({
      applicationApproved,
      moduleProgress: progress,
      assignments,
      simulationAttempts: simulations,
    });

    return {
      flagEnabled,
      batchCode: app?.batchCode ?? null,
      eligibility,
      certificate,
    };
  }

  const sb = actor.supabase;
  const [
    { data: flagRow },
    { data: appRows },
    { data: progRows },
    { data: assignRows },
    { data: simRows },
    { data: certRows },
  ] = await Promise.all([
    sb
      .from("feature_flags")
      .select("enabled")
      .eq("key", "certificates")
      .maybeSingle(),
    sb
      .from("internship_applications")
      .select("status, batch_code")
      .eq("user_id", actor.userId)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("internship_module_progress")
      .select(
        "module_id, reading_completed, quiz_score, quiz_total, quiz_passed, updated_at"
      )
      .eq("user_id", actor.userId),
    sb
      .from("internship_assignment_submissions")
      .select(
        "id, user_id, module_id, response_text, status, submitted_at, updated_at"
      )
      .eq("user_id", actor.userId),
    sb
      .from("internship_simulation_attempts")
      .select(
        "id, user_id, simulation_id, selected_option_id, reflection_note, is_ethical_best_practice, created_at"
      )
      .eq("user_id", actor.userId),
    sb
      .from("internship_certificates")
      .select("*")
      .eq("user_id", actor.userId)
      .limit(1),
  ]);

  const progress: ModuleProgressRecord[] = (progRows ?? []).map((p) => ({
    moduleId: p.module_id,
    readingCompleted: p.reading_completed,
    quizScore: p.quiz_score,
    quizTotal: p.quiz_total,
    quizPassed: p.quiz_passed,
    updatedAt: p.updated_at,
  }));

  const assignments: AssignmentSubmissionRecord[] = (assignRows ?? []).map(
    (a) => ({
      id: a.id,
      userId: a.user_id,
      moduleId: a.module_id,
      responseText: a.response_text,
      status: a.status,
      submittedAt: a.submitted_at,
      updatedAt: a.updated_at,
    })
  );

  const simulations: SimulationAttemptRecord[] = (simRows ?? []).map((s) => ({
    id: s.id,
    userId: s.user_id,
    simulationId: s.simulation_id,
    selectedOptionId: s.selected_option_id,
    reflectionNote: s.reflection_note,
    isEthicalBestPractice: s.is_ethical_best_practice,
    createdAt: s.created_at,
  }));

  const appRow = appRows?.[0] ?? null;
  const applicationApproved =
    appRow?.status === "approved" || actor.roles.includes("psychology_student");

  const eligibility = evaluateCertificateEligibility({
    applicationApproved,
    moduleProgress: progress,
    assignments,
    simulationAttempts: simulations,
  });

  const certRow = certRows?.[0] ?? null;
  const certificate: InternshipCertificateRecord | null = certRow
    ? {
        id: certRow.id,
        userId: certRow.user_id,
        certificateCode: certRow.certificate_code,
        recipientName: certRow.recipient_name,
        programTitle: certRow.program_title,
        batchCode: certRow.batch_code,
        nonAccreditationNotice: certRow.non_accreditation_notice,
        issuedAt: certRow.issued_at,
        revokedAt: certRow.revoked_at,
      }
    : null;

  return {
    flagEnabled:
      typeof flagRow?.enabled === "boolean"
        ? flagRow.enabled
        : envFlags.certificates,
    batchCode: appRow?.batch_code ?? null,
    eligibility,
    certificate,
  };
}

export async function GET(request: Request) {
  const guard = await requireInternshipApiAccess("internship.learn", request);
  if (!guard.ok) return guard.response;

  const state = await loadLearnerCertificateState(guard.actor);
  return NextResponse.json({
    ok: true,
    mode: guard.actor.mode,
    ...state,
    nonAccreditationNotice: CERTIFICATE_NON_ACCREDITATION_NOTICE,
  });
}

export async function POST(request: Request) {
  const guard = await requireInternshipApiAccess("internship.learn", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const state = await loadLearnerCertificateState(actor);

  if (!state.flagEnabled) {
    return NextResponse.json(
      {
        ok: false,
        code: "FLAG_DISABLED",
        message:
          "Certificate issuance is currently turned off by the certificates feature flag pending curriculum and legal wording approval.",
      },
      { status: 403 }
    );
  }

  if (state.certificate) {
    return NextResponse.json({
      ok: true,
      certificate: state.certificate,
    });
  }

  if (!state.eligibility.eligible) {
    return NextResponse.json(
      {
        ok: false,
        code: "INCOMPLETE_REQUIREMENTS",
        message:
          "Complete all 4 learning modules, quizzes, assignments, and 3 fictional ethical case simulations before claiming a completion certificate.",
        eligibility: state.eligibility,
      },
      { status: 400 }
    );
  }

  const certificateCode = generateInternshipCertificateCode();
  const now = new Date().toISOString();

  if (actor.mode === "local_preview" || !actor.supabase) {
    const created: InternshipCertificateRecord = {
      id: crypto.randomUUID(),
      userId: actor.userId,
      certificateCode,
      recipientName: actor.displayName,
      programTitle: INTERNSHIP_PROGRAM_TITLE,
      batchCode: state.batchCode,
      nonAccreditationNotice: CERTIFICATE_NON_ACCREDITATION_NOTICE,
      issuedAt: now,
      revokedAt: null,
    };
    getLocalInternshipStore().certificates.push(created);
    return NextResponse.json({ ok: true, certificate: created }, { status: 201 });
  }

  const { data, error } = await actor.supabase
    .from("internship_certificates")
    .insert({
      user_id: actor.userId,
      certificate_code: certificateCode,
      recipient_name: actor.displayName,
      program_title: INTERNSHIP_PROGRAM_TITLE,
      batch_code: state.batchCode,
      non_accreditation_notice: CERTIFICATE_NON_ACCREDITATION_NOTICE,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error?.message ?? "Issuance failed." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      certificate: {
        id: data.id,
        userId: data.user_id,
        certificateCode: data.certificate_code,
        recipientName: data.recipient_name,
        programTitle: data.program_title,
        batchCode: data.batch_code,
        nonAccreditationNotice: data.non_accreditation_notice,
        issuedAt: data.issued_at,
        revokedAt: data.revoked_at,
      },
    },
    { status: 201 }
  );
}
