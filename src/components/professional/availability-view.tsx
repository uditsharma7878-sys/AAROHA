"use client";

import * as React from "react";
import { CalendarDays, Lock, Plus } from "lucide-react";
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
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type {
  AvailabilitySlotRecord,
  SessionFormat,
} from "@/modules/professional/types";

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ProfessionalAvailabilityView() {
  const t = useTranslations("professionalPortal.availability");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [verificationStatus, setVerificationStatus] = React.useState<
    string | null
  >(null);
  const [slots, setSlots] = React.useState<AvailabilitySlotRecord[]>([]);

  const defaultStart = React.useMemo(() => {
    const d = new Date(Date.now() + 48 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalDateTimeInput(d);
  }, []);

  const [startInput, setStartInput] = React.useState(defaultStart);
  const [durationMinutes, setDurationMinutes] = React.useState("50");
  const [sessionFormat, setSessionFormat] =
    React.useState<SessionFormat>("video");
  const [saving, setSaving] = React.useState(false);

  const loadSlots = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/professional/availability");
      const json = await res.json();
      if (res.ok) {
        setVerificationStatus(json.verificationStatus ?? null);
        setSlots(json.slots ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const startsDate = new Date(startInput);
      const mins = Math.max(15, Math.min(180, Number(durationMinutes) || 50));
      const endsDate = new Date(startsDate.getTime() + mins * 60 * 1000);

      const res = await fetch("/api/professional/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startsAt: startsDate.toISOString(),
          endsAt: endsDate.toISOString(),
          timezone: "Asia/Kolkata",
          sessionFormat,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastAdded"), tone: "success" });
        await loadSlots();
      } else {
        pushToast({
          title: json.message ?? "Could not add availability slot.",
          tone: "warning",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSlot = async (slot: AvailabilitySlotRecord) => {
    const res = await fetch("/api/professional/availability", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId: slot.id, isActive: !slot.isActive }),
    });
    if (res.ok) {
      pushToast({ title: t("toastUpdated"), tone: "success" });
      await loadSlots();
    }
  };

  const approved = verificationStatus === "approved";

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("subtitle")}</p>
      </div>

      {!loading && !approved ? (
        <Alert variant="warning">
          <AlertTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            {t("lockedTitle")}
          </AlertTitle>
          <AlertDescription>{t("lockedBody")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">{t("addTitle")}</CardTitle>
            <CardDescription>{t("addDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSlot} className="space-y-3">
              <div>
                <Label htmlFor="slot-start">{t("startLabel")}</Label>
                <Input
                  id="slot-start"
                  type="datetime-local"
                  required
                  disabled={!approved}
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="slot-dur">{t("durationLabel")}</Label>
                <Input
                  id="slot-dur"
                  type="number"
                  min={15}
                  max={180}
                  disabled={!approved}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="slot-fmt">{t("formatLabel")}</Label>
                <select
                  id="slot-fmt"
                  disabled={!approved}
                  value={sessionFormat}
                  onChange={(e) =>
                    setSessionFormat(e.target.value as SessionFormat)
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-[#090d12]"
                >
                  <option value="video">Video</option>
                  <option value="audio">Audio</option>
                  <option value="chat">Chat</option>
                </select>
              </div>
              <Button
                type="submit"
                size="sm"
                className="w-full"
                disabled={!approved || saving}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                {t("addButton")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-stone-200 bg-white lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4 text-[#135e50]" />
              {t("listTitle")} ({slots.length})
            </CardTitle>
            <CardDescription>{t("listDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
            ) : slots.length === 0 ? (
              <EmptyState title={t("emptyTitle")} description={t("emptyDesc")} />
            ) : (
              <div className="space-y-3">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#f8fafc] p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#090d12]">
                        {new Date(slot.startsAt).toLocaleString()} –{" "}
                        {new Date(slot.endsAt).toLocaleTimeString()}
                      </div>
                      <div className="text-[#4d5e68]">
                        {slot.sessionFormat} · {slot.timezone}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={slot.isActive ? "success" : "neutral"}>
                        {slot.isActive ? "Active" : "Paused"}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!approved}
                        onClick={() => handleToggleSlot(slot)}
                      >
                        {slot.isActive ? t("pauseButton") : t("activateButton")}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
