import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { requireInternshipApiAccess } from "@/lib/supabase/internship-auth";
import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import { getFeatureFlags } from "@/modules/feature-flags";
import {
  evaluateCertificateEligibility,
  getLocalInternshipStore,
  type AssignmentSubmissionRecord,
  type ModuleProgressRecord,
  type SimulationAttemptRecord,
} from "@/modules/internship";

export async function GET(request: Request) {
  const guard = await requireInternshipApiAccess("internship.access", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  const envFlags = getFeatureFlags(getEnv());

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalInternshipStore();
    const adminStore = getLocalAdminStore();
    const app =
      store.applications.find((a) => a.userId === actor.userId) ?? null;
    const progress = store.moduleProgress.get(actor.userId) ?? [];
    const assignments = store.assignments.filter(
      (a) => a.userId === actor.userId
    );
    const simulations = store.simulationAttempts.filter(
      (s) => s.userId === actor.userId
    );
    const communityPostsCount = store.communityPosts.filter(
      (p) => p.authorUserId === actor.userId
    ).length;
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

    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      portfolio: {
        displayName: actor.displayName,
        roles: actor.roles,
        application: app,
        eligibility,
        communityPostsCount,
        ethicalBestPracticeSimulations: new Set(
          simulations
            .filter((s) => s.isEthicalBestPractice)
            .map((s) => s.simulationId)
        ).size,
        assignments,
        certificate,
        flags: {
          mentorship: adminStore.featureFlags.mentorship.enabled,
          certificates: adminStore.featureFlags.certificates.enabled,
        },
      },
    });
  }

  const sb = actor.supabase;
  const [
    { data: appRows },
    { data: progRows },
    { data: assignRows },
    { data: simRows },
    { count: postCount },
    { data: certRows },
    { data: flagRows },
  ] = await Promise.all([
    sb
      .from("internship_applications")
      .select(
        "id, status, institution, degree_program, year_of_study, batch_code, mentor_label, created_at"
      )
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
      .select("id, user_id, module_id, response_text, status, submitted_at, updated_at")
      .eq("user_id", actor.userId),
    sb
      .from("internship_simulation_attempts")
      .select(
        "id, user_id, simulation_id, selected_option_id, reflection_note, is_ethical_best_practice, created_at"
      )
      .eq("user_id", actor.userId),
    sb
      .from("internship_community_posts")
      .select("*", { count: "exact", head: true })
      .eq("author_user_id", actor.userId),
    sb
      .from("internship_certificates")
      .select("*")
      .eq("user_id", actor.userId)
      .limit(1),
    sb
      .from("feature_flags")
      .select("key, enabled")
      .in("key", ["mentorship", "certificates"]),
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

  const flagMap = new Map((flagRows ?? []).map((f) => [f.key, f.enabled]));

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    portfolio: {
      displayName: actor.displayName,
      roles: actor.roles,
      application: appRow
        ? {
            id: appRow.id,
            status: appRow.status,
            institution: appRow.institution,
            degreeProgram: appRow.degree_program,
            yearOfStudy: appRow.year_of_study,
            batchCode: appRow.batch_code,
            mentorLabel: appRow.mentor_label,
            createdAt: appRow.created_at,
          }
        : null,
      eligibility,
      communityPostsCount: postCount ?? 0,
      ethicalBestPracticeSimulations: new Set(
        simulations
          .filter((s) => s.isEthicalBestPractice)
          .map((s) => s.simulationId)
      ).size,
      assignments,
      certificate: certRows?.[0] ?? null,
      flags: {
        mentorship: flagMap.get("mentorship") ?? envFlags.mentorship,
        certificates: flagMap.get("certificates") ?? envFlags.certificates,
      },
    },
  });
}
