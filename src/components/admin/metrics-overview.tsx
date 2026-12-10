"use client";

import * as React from "react";
import {
  BookOpen,
  CalendarOff,
  ClipboardCheck,
  ShieldCheck,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import type { AdminMetricsSnapshot } from "@/modules/admin";

export function MetricsOverview() {
  const [metrics, setMetrics] = React.useState<AdminMetricsSnapshot | null>(
    null
  );
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/metrics")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? "Unable to load metrics.");
        return json.metrics as AdminMetricsSnapshot;
      })
      .then((data) => {
        if (active) setMetrics(data);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(err instanceof Error ? err.message : "Load error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((k) => (
          <div
            key={k}
            className="h-32 animate-pulse rounded-2xl border border-stone-200 bg-white p-5"
          />
        ))}
      </div>
    );
  }

  if (errorMsg || !metrics) {
    return (
      <Alert variant="warning">
        <AlertTitle>Unable to load operational metrics</AlertTitle>
        <AlertDescription>
          {errorMsg ?? "Unexpected metrics response."}
        </AlertDescription>
      </Alert>
    );
  }

  const statCards = [
    {
      title: "Users (18+ Profiles)",
      value: metrics.users.total,
      sub: `${metrics.users.active} active · ${metrics.users.suspended} suspended`,
      Icon: Users,
      href: "/admin/users",
    },
    {
      title: "Applications & Verifications",
      value: metrics.pendingVerifications,
      sub: `Internship: ${metrics.applications.internshipTotal} · Professional: ${metrics.applications.professionalTotal}`,
      Icon: ClipboardCheck,
      href: "/admin/reviews",
    },
    {
      title: "Verified Professionals",
      value: metrics.verifiedProfessionals,
      sub:
        metrics.verifiedProfessionals === 0
          ? "Zero clinicians verified yet (honest launch state)"
          : "Active credential-verified psychologists",
      Icon: ShieldCheck,
      href: "/admin/reviews",
    },
    {
      title: "CMS Guides & Announcements",
      value: metrics.resourceUsage.publishedGuides,
      sub: `${metrics.resourceUsage.draftGuides} drafts · ${metrics.resourceUsage.activeAnnouncements} active notices`,
      Icon: BookOpen,
      href: "/admin/cms",
    },
    {
      title: "Moderation Queue",
      value:
        metrics.moderationCounts.open + metrics.moderationCounts.underReview,
      sub: `${metrics.moderationCounts.open} open · ${metrics.moderationCounts.resolvedOrDismissed} closed`,
      Icon: ShieldAlert,
      href: "/admin/moderation",
    },
    {
      title: "Appointment Stats",
      value: metrics.appointmentStats.total,
      sub: metrics.appointmentStats.flagEnabled
        ? `${metrics.appointmentStats.upcoming} upcoming · ${metrics.appointmentStats.completed} completed`
        : "Appointments feature flag: OFF",
      Icon: CalendarOff,
      href: "/admin/flags",
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="neutral">Governance · Real Counts Only</Badge>
          <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
            Platform Operations Overview
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#253342]">
            All counts come directly from operational tables. Zero synthetic
            users, zero simulated clinicians, and zero private conversation or
            journal content appear here.
          </p>
        </div>
      </div>

      <Alert variant="info">
        <AlertTitle>Privacy Boundary Active (Postgres RLS Enforced)</AlertTitle>
        <AlertDescription className="text-xs">
          Personal journals, mood notes, AI chat transcripts, opt-in AI memory,
          and assessment responses remain invisible to admin and super-admin
          dashboards.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map(({ title, value, sub, Icon, href }) => (
          <Link key={title} href={href} className="group block">
            <Card className="h-full border-stone-200 bg-white transition-colors group-hover:border-[#135e50]">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-[#253342]">
                  {title}
                </CardTitle>
                <Icon className="h-4 w-4 text-[#135e50]" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold text-[#090d12]">
                  {value}
                </div>
                <p className="mt-1 text-xs text-[#4d5e68]">{sub}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">Pending Verifications</CardTitle>
            <CardDescription>
              Internship & credential applications awaiting review
            </CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.pendingVerifications === 0 ? (
              <EmptyState
                title="No pending applications"
                description="Real applicant records will appear once Phase 7/8 onboarding submissions open."
              />
            ) : (
              <p className="text-sm text-[#253342]">
                {metrics.pendingVerifications} applications currently pending.{" "}
                <Link href="/admin/reviews" className="font-semibold underline">
                  Open Review Queue
                </Link>
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Moderation & Safeguarding
            </CardTitle>
            <CardDescription>
              Open safety and community moderation reports
            </CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.moderationCounts.open +
              metrics.moderationCounts.underReview ===
            0 ? (
              <EmptyState
                title="Moderation queue is clear"
                description="No open community flags or safety reports require action right now."
              />
            ) : (
              <p className="text-sm text-[#253342]">
                {metrics.moderationCounts.open} open items awaiting review.{" "}
                <Link
                  href="/admin/moderation"
                  className="font-semibold underline"
                >
                  Open Moderation Queue
                </Link>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
