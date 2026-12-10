"use client";

import * as React from "react";
import { Bell, GraduationCap } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type {
  AppointmentNotificationRecord,
  ProfessionalNotificationRecord,
} from "@/modules/professional/types";

export function ProfessionalNotificationsMentorshipView() {
  const t = useTranslations("professionalPortal.notifications");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [proNotes, setProNotes] = React.useState<
    ProfessionalNotificationRecord[]
  >([]);
  const [apptNotes, setApptNotes] = React.useState<
    AppointmentNotificationRecord[]
  >([]);
  const [mentorshipFlag, setMentorshipFlag] = React.useState(false);
  const [mentorshipOptIn, setMentorshipOptIn] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [notifRes, profRes] = await Promise.all([
        fetch("/api/professional/notifications"),
        fetch("/api/professional/profile"),
      ]);
      const notifJson = await notifRes.json();
      const profJson = await profRes.json();
      if (notifRes.ok) {
        setProNotes(notifJson.professionalNotifications ?? []);
        setApptNotes(notifJson.appointmentNotifications ?? []);
      }
      if (profRes.ok) {
        setMentorshipFlag(Boolean(profJson.flags?.mentorship));
        setMentorshipOptIn(Boolean(profJson.profile?.mentorshipOptIn));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkRead = async (
    kind: "professional" | "appointment",
    id: string
  ) => {
    const res = await fetch("/api/professional/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id }),
    });
    if (res.ok) await loadData();
  };

  const handleToggleMentorship = async () => {
    const profRes = await fetch("/api/professional/profile");
    const profJson = await profRes.json();
    const p = profJson.profile;
    if (!p) return;
    const res = await fetch("/api/professional/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline: p.headline,
        bio: p.bio,
        specialization: p.specialization,
        practiceAreas: p.practiceAreas,
        languages: p.languages,
        sessionFormats: p.sessionFormats,
        timezone: p.timezone,
        cancellationNoticeHours: p.cancellationNoticeHours,
        rescheduleNoticeHours: p.rescheduleNoticeHours,
        mentorshipOptIn: !mentorshipOptIn,
        confidentialityAcknowledged: p.confidentialityAcknowledged,
        isPubliclyListed: p.isPubliclyListed,
      }),
    });
    if (res.ok) {
      pushToast({ title: t("toastMentorshipUpdated"), tone: "success" });
      await loadData();
    }
  };

  const combined = [
    ...proNotes.map((n) => ({ ...n, kind: "professional" as const })),
    ...apptNotes.map((n) => ({ ...n, kind: "appointment" as const })),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("subtitle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-stone-200 bg-white lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-[#135e50]" />
              {t("inboxTitle")} ({combined.length})
            </CardTitle>
            <CardDescription>{t("inboxDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
            ) : combined.length === 0 ? (
              <EmptyState title={t("emptyTitle")} description={t("emptyDesc")} />
            ) : (
              <div className="space-y-3">
                {combined.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#090d12]">
                        {n.title}
                      </span>
                      {!n.readAt && <Badge variant="warning">New</Badge>}
                    </div>
                    <p className="mt-1 text-[#253342]">{n.body}</p>
                    {!n.readAt && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 h-7 px-2 text-xs"
                        onClick={() => handleMarkRead(n.kind, n.id)}
                      >
                        {t("markRead")}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit border-stone-200 bg-white">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-[#135e50]" />
                {t("mentorshipTitle")}
              </CardTitle>
              <Badge variant={mentorshipFlag ? "success" : "warning"}>
                {mentorshipFlag ? "ON" : "OFF"}
              </Badge>
            </div>
            <CardDescription>{t("mentorshipDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[#253342]">
            {!mentorshipFlag ? (
              <Alert variant="warning">
                <AlertTitle>{t("mentorshipOffTitle")}</AlertTitle>
                <AlertDescription>{t("mentorshipOffBody")}</AlertDescription>
              </Alert>
            ) : (
              <>
                <p>{t("mentorshipOnBody")}</p>
                <Button size="sm" onClick={handleToggleMentorship}>
                  {mentorshipOptIn
                    ? t("mentorshipOptOut")
                    : t("mentorshipOptIn")}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
