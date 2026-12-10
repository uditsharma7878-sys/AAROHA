"use client";

import * as React from "react";
import { CalendarClock, CheckCircle2, ShieldCheck } from "lucide-react";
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
import { Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type {
  AppointmentNotificationRecord,
  AppointmentRecord,
  AvailabilitySlotRecord,
} from "@/modules/professional/types";

interface PublicApprovedProfessional {
  userId: string;
  displayName: string;
  headline: string;
  bio: string;
  registrationCouncil: string;
  specialization: string;
  practiceAreas: string[];
  languages: string[];
  sessionFormats: string[];
  timezone: string;
  cancellationNoticeHours: number;
  rescheduleNoticeHours: number;
  availableSlots: AvailabilitySlotRecord[];
}

export function WellnessAppointmentsView() {
  const t = useTranslations("wellnessApp.appointments");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [serviceAvailable, setServiceAvailable] = React.useState(false);
  const [flagEnabled, setFlagEnabled] = React.useState(false);
  const [approvedCount, setApprovedCount] = React.useState(0);
  const [professionals, setProfessionals] = React.useState<
    PublicApprovedProfessional[]
  >([]);
  const [appointments, setAppointments] = React.useState<AppointmentRecord[]>(
    []
  );
  const [notifications, setNotifications] = React.useState<
    AppointmentNotificationRecord[]
  >([]);

  const [consentChecked, setConsentChecked] = React.useState(false);
  const [clientNote, setClientNote] = React.useState("");
  const [bookingSlotId, setBookingSlotId] = React.useState<string | null>(null);
  const [cancelReasonById, setCancelReasonById] = React.useState<
    Record<string, string>
  >({});
  const [rescheduleSlotById, setRescheduleSlotById] = React.useState<
    Record<string, string>
  >({});

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/appointments");
      const json = await res.json();
      if (res.ok) {
        setServiceAvailable(Boolean(json.serviceAvailable));
        setFlagEnabled(Boolean(json.flagEnabled));
        setApprovedCount(Number(json.approvedCount ?? 0));
        setProfessionals(json.professionals ?? []);
        setAppointments(json.appointments ?? []);
        setNotifications(json.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBook = async (professionalUserId: string, slotId: string) => {
    if (!consentChecked) {
      pushToast({ title: t("consentRequiredToast"), tone: "warning" });
      return;
    }
    setBookingSlotId(slotId);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "book",
          professionalUserId,
          slotId,
          sessionConfidentialityConsent: true,
          clientNote,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastBooked"), tone: "success" });
        setClientNote("");
        await loadData();
      } else {
        pushToast({
          title: json.message ?? "Could not book slot.",
          tone: "warning",
        });
      }
    } finally {
      setBookingSlotId(null);
    }
  };

  const handleCancel = async (appointmentId: string) => {
    const reason =
      (cancelReasonById[appointmentId] ?? "").trim() ||
      "Client requested cancellation";
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", appointmentId, reason }),
    });
    const json = await res.json();
    if (res.ok) {
      pushToast({
        title: `Cancelled (${json.policy?.policyOutcome ?? "recorded"}).`,
        tone: "success",
      });
      await loadData();
    } else {
      pushToast({ title: json.message ?? "Cancel failed.", tone: "warning" });
    }
  };

  const handleReschedule = async (appointmentId: string) => {
    const newSlotId = rescheduleSlotById[appointmentId];
    if (!newSlotId) return;
    const res = await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reschedule",
        appointmentId,
        newSlotId,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      pushToast({ title: t("toastRescheduled"), tone: "success" });
      await loadData();
    } else {
      pushToast({
        title: json.message ?? "Reschedule blocked by policy or conflict.",
        tone: "warning",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge variant="neutral">{t("badge")}</Badge>
          <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[#253342]">
            {t("subtitle")}
          </p>
        </div>
        <Badge variant={flagEnabled ? "success" : "warning"}>
          appointments: {flagEnabled ? "ON" : "OFF (Safe Launch)"}
        </Badge>
      </div>

      <Alert variant="info">
        <AlertTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#135e50]" />
          {t("confidentialityTitle")}
        </AlertTitle>
        <AlertDescription>{t("confidentialityBody")}</AlertDescription>
      </Alert>

      {loading ? (
        <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
      ) : !serviceAvailable ? (
        <Card className="border-amber-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarClock className="h-5 w-5 text-amber-700" />
              {t("unavailableTitle")}
            </CardTitle>
            <CardDescription>
              {approvedCount === 0
                ? t("noApprovedProfessionalsDesc")
                : t("flagOffDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#253342]">
            {t("unavailableBody")}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Consent & Booking Note */}
          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">{t("consentCardTitle")}</CardTitle>
              <CardDescription>{t("consentCardDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-stone-200 bg-[#f8fafc] p-3 text-xs text-[#253342]">
                <input
                  id="appt-consent-checkbox"
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                />
                <span>{t("consentCheckboxLabel")}</span>
              </label>
              <div>
                <Label htmlFor="appt-client-note" className="text-xs">
                  {t("optionalNoteLabel")}
                </Label>
                <Textarea
                  id="appt-client-note"
                  rows={2}
                  value={clientNote}
                  onChange={(e) => setClientNote(e.target.value)}
                  placeholder={t("optionalNotePlaceholder")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Approved Professionals */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[#090d12]">
              {t("directoryHeading")} ({professionals.length})
            </h2>
            {professionals.map((pro) => (
              <Card key={pro.userId} className="border-stone-200 bg-white">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CheckCircle2 className="h-4 w-4 text-[#135e50]" />
                        {pro.displayName}
                      </CardTitle>
                      <CardDescription>
                        {pro.specialization} · {pro.registrationCouncil}
                      </CardDescription>
                    </div>
                    <Badge variant="neutral">
                      Policy: {pro.cancellationNoticeHours}h cancel /{" "}
                      {pro.rescheduleNoticeHours}h reschedule
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-[#253342]">{pro.bio}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {pro.practiceAreas.map((area) => (
                      <Badge key={area} variant="neutral">
                        {area}
                      </Badge>
                    ))}
                    {pro.languages.map((lang) => (
                      <Badge key={lang} variant="neutral">
                        {lang.toUpperCase()}
                      </Badge>
                    ))}
                  </div>

                  {pro.availableSlots.length === 0 ? (
                    <p className="text-xs text-[#4d5e68]">{t("noSlots")}</p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {pro.availableSlots.map((slot) => (
                        <Button
                          key={slot.id}
                          size="sm"
                          disabled={bookingSlotId === slot.id}
                          onClick={() => handleBook(pro.userId, slot.id)}
                        >
                          {new Date(slot.startsAt).toLocaleString()} (
                          {slot.sessionFormat})
                        </Button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* My Appointments */}
      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            {t("myAppointmentsTitle")} ({appointments.length})
          </CardTitle>
          <CardDescription>{t("myAppointmentsDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          {appointments.length === 0 ? (
            <EmptyState
              title={t("noAppointmentsTitle")}
              description={t("noAppointmentsDesc")}
            />
          ) : (
            <div className="space-y-3">
              {appointments.map((appt) => {
                const pro = professionals.find(
                  (p) => p.userId === appt.professionalUserId
                );
                const activeStatus =
                  appt.status === "booked" || appt.status === "confirmed";
                return (
                  <div
                    key={appt.id}
                    className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#090d12]">
                          {appt.professionalDisplayName} · {appt.sessionFormat}
                        </div>
                        <div className="text-[#4d5e68]">
                          {new Date(appt.startsAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {appt.policyOutcome !== "none" && (
                          <Badge variant="neutral">{appt.policyOutcome}</Badge>
                        )}
                        <Badge variant="neutral">{appt.status}</Badge>
                      </div>
                    </div>

                    {activeStatus && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {pro && pro.availableSlots.length > 0 && (
                          <>
                            <select
                              value={rescheduleSlotById[appt.id] ?? ""}
                              onChange={(e) =>
                                setRescheduleSlotById((prev) => ({
                                  ...prev,
                                  [appt.id]: e.target.value,
                                }))
                              }
                              className="h-9 rounded-lg border border-stone-200 bg-white px-2 text-xs"
                            >
                              <option value="">
                                Select new slot to reschedule
                              </option>
                              {pro.availableSlots.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {new Date(s.startsAt).toLocaleString()}
                                </option>
                              ))}
                            </select>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReschedule(appt.id)}
                            >
                              Reschedule
                            </Button>
                          </>
                        )}
                        <Input
                          className="max-w-xs"
                          value={cancelReasonById[appt.id] ?? ""}
                          onChange={(e) =>
                            setCancelReasonById((prev) => ({
                              ...prev,
                              [appt.id]: e.target.value,
                            }))
                          }
                          placeholder="Reason to cancel"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancel(appt.id)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {notifications.length > 0 && (
        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">{t("notificationsTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-lg border border-stone-200 bg-[#f8fafc] p-3"
              >
                <div className="font-semibold text-[#090d12]">{n.title}</div>
                <div className="mt-0.5 text-[#253342]">{n.body}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
