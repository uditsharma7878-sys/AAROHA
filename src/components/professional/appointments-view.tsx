"use client";

import * as React from "react";
import { CalendarClock, ShieldCheck } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type { AppointmentRecord } from "@/modules/professional/types";

export function ProfessionalAppointmentsView() {
  const t = useTranslations("professionalPortal.appointments");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [approved, setApproved] = React.useState(false);
  const [appointments, setAppointments] = React.useState<AppointmentRecord[]>(
    []
  );
  const [reasonById, setReasonById] = React.useState<Record<string, string>>(
    {}
  );

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/professional/appointments");
      const json = await res.json();
      if (res.ok) {
        setApproved(Boolean(json.approved));
        setAppointments(json.appointments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatus = async (
    appointmentId: string,
    status: "confirmed" | "completed" | "cancelled" | "no_show"
  ) => {
    const res = await fetch("/api/professional/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointmentId,
        status,
        reason: reasonById[appointmentId] ?? "",
      }),
    });
    const json = await res.json();
    if (res.ok) {
      pushToast({ title: `Session marked ${status}.`, tone: "success" });
      await loadData();
    } else {
      pushToast({
        title: json.message ?? "Could not update session.",
        tone: "warning",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("subtitle")}</p>
      </div>

      <Alert variant="info">
        <AlertTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#135e50]" />
          {t("confidentialityTitle")}
        </AlertTitle>
        <AlertDescription>{t("confidentialityBody")}</AlertDescription>
      </Alert>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4 text-[#135e50]" />
            {t("listTitle")} ({appointments.length})
          </CardTitle>
          <CardDescription>{t("listDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
          ) : !approved ? (
            <EmptyState
              title={t("unapprovedTitle")}
              description={t("unapprovedDesc")}
            />
          ) : appointments.length === 0 ? (
            <EmptyState title={t("emptyTitle")} description={t("emptyDesc")} />
          ) : (
            <div className="space-y-4">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#090d12]">
                        {appt.clientDisplayName} · {appt.sessionFormat}
                      </div>
                      <div className="text-[#4d5e68]">
                        {new Date(appt.startsAt).toLocaleString()} –{" "}
                        {new Date(appt.endsAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {appt.sessionConfidentialityConsent && (
                        <Badge variant="success">Consent Granted</Badge>
                      )}
                      <Badge variant="neutral">{appt.status}</Badge>
                    </div>
                  </div>
                  {appt.clientNote && (
                    <p className="mt-2 text-[#253342]">Note: {appt.clientNote}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Input
                      className="max-w-xs"
                      value={reasonById[appt.id] ?? ""}
                      onChange={(e) =>
                        setReasonById((prev) => ({
                          ...prev,
                          [appt.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional status or cancellation note"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatus(appt.id, "confirmed")}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleStatus(appt.id, "completed")}
                    >
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatus(appt.id, "cancelled")}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatus(appt.id, "no_show")}
                    >
                      No Show
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
