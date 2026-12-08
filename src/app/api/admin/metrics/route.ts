import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import {
  computeLocalAdminMetrics,
  type AdminMetricsSnapshot,
} from "@/modules/admin";
import { getEnv } from "@/lib/env";
import { getFeatureFlags } from "@/modules/feature-flags";

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.access", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      metrics: computeLocalAdminMetrics(),
    });
  }

  const sb = actor.supabase;
  const flags = getFeatureFlags(getEnv());

  const [
    totalUsersRes,
    activeUsersRes,
    suspendedUsersRes,
    verifiedProsRes,
    internTotalRes,
    internPendingRes,
    proTotalRes,
    proPendingRes,
    pubGuidesRes,
    draftGuidesRes,
    activeAnnRes,
    modOpenRes,
    modReviewRes,
    modResolvedRes,
    flagRes,
  ] = await Promise.all([
    sb.from("profiles").select("*", { count: "exact", head: true }),
    sb
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("account_status", "active"),
    sb
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("account_status", "suspended"),
    sb
      .from("professional_profiles")
      .select("*", { count: "exact", head: true })
      .eq("verification_status", "approved")
      .eq("is_publicly_listed", true),
    sb
      .from("internship_applications")
      .select("*", { count: "exact", head: true }),
    sb
      .from("internship_applications")
      .select("*", { count: "exact", head: true })
      .in("status", ["pending", "in_review"]),
    sb
      .from("professional_applications")
      .select("*", { count: "exact", head: true }),
    sb
      .from("professional_applications")
      .select("*", { count: "exact", head: true })
      .in("status", ["submitted", "pending_verification", "under_review"]),
    sb
      .from("wellness_resources")
      .select("*", { count: "exact", head: true })
      .eq("published", true),
    sb
      .from("wellness_resources")
      .select("*", { count: "exact", head: true })
      .eq("published", false),
    sb
      .from("platform_announcements")
      .select("*", { count: "exact", head: true })
      .eq("active", true),
    sb
      .from("moderation_queue")
      .select("*", { count: "exact", head: true })
      .eq("status", "open"),
    sb
      .from("moderation_queue")
      .select("*", { count: "exact", head: true })
      .eq("status", "under_review"),
    sb
      .from("moderation_queue")
      .select("*", { count: "exact", head: true })
      .in("status", ["resolved", "dismissed"]),
    sb
      .from("feature_flags")
      .select("key, enabled")
      .eq("key", "appointments")
      .maybeSingle(),
  ]);

  const appointmentsEnabled =
    typeof flagRes.data?.enabled === "boolean"
      ? flagRes.data.enabled
      : flags.appointments;

  const internshipPending = internPendingRes.count ?? 0;
  const professionalPending = proPendingRes.count ?? 0;

  // Strictly operational counts only; zero private wellness or AI text included.
  const metrics: AdminMetricsSnapshot = {
    users: {
      total: totalUsersRes.count ?? 0,
      active: activeUsersRes.count ?? 0,
      suspended: suspendedUsersRes.count ?? 0,
    },
    applications: {
      internshipTotal: internTotalRes.count ?? 0,
      internshipPending,
      professionalTotal: proTotalRes.count ?? 0,
      professionalPending,
    },
    verifiedProfessionals: verifiedProsRes.count ?? 0,
    pendingVerifications: internshipPending + professionalPending,
    resourceUsage: {
      publishedGuides: pubGuidesRes.count ?? 0,
      draftGuides: draftGuidesRes.count ?? 0,
      aggregateMoodLogs: 0,
      aggregateCheckIns: 0,
      aggregateAssessments: 0,
      activeAnnouncements: activeAnnRes.count ?? 0,
    },
    moderationCounts: {
      open: modOpenRes.count ?? 0,
      underReview: modReviewRes.count ?? 0,
      resolvedOrDismissed: modResolvedRes.count ?? 0,
    },
    appointmentStats: {
      flagEnabled: appointmentsEnabled,
      total: 0,
      upcoming: 0,
      completed: 0,
    },
  };

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    metrics,
  });
}
