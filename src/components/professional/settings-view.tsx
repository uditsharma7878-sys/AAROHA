"use client";

import * as React from "react";
import { Save, Settings, ShieldCheck } from "lucide-react";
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
import type { ProfessionalProfileRecord } from "@/modules/professional/types";

export function ProfessionalSettingsView() {
  const t = useTranslations("professionalPortal.settings");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [profile, setProfile] =
    React.useState<ProfessionalProfileRecord | null>(null);
  const [cancelHours, setCancelHours] = React.useState("24");
  const [rescheduleHours, setRescheduleHours] = React.useState("24");
  const [confidentialityAck, setConfidentialityAck] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const loadSettings = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/professional/profile");
      const json = await res.json();
      if (res.ok && json.profile) {
        const p = json.profile as ProfessionalProfileRecord;
        setProfile(p);
        setCancelHours(String(p.cancellationNoticeHours));
        setRescheduleHours(String(p.rescheduleNoticeHours));
        setConfidentialityAck(p.confidentialityAcknowledged);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/professional/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: profile.headline,
          bio: profile.bio,
          specialization: profile.specialization,
          practiceAreas: profile.practiceAreas,
          languages: profile.languages,
          sessionFormats: profile.sessionFormats,
          timezone: profile.timezone,
          cancellationNoticeHours: Number(cancelHours) || 24,
          rescheduleNoticeHours: Number(rescheduleHours) || 24,
          mentorshipOptIn: profile.mentorshipOptIn,
          confidentialityAcknowledged: confidentialityAck,
          isPubliclyListed: profile.isPubliclyListed,
        }),
      });
      if (res.ok) {
        pushToast({ title: t("toastSaved"), tone: "success" });
        await loadSettings();
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-[#4d5e68]">{t("loading")}</p>;
  if (!profile) {
    return (
      <EmptyState
        title={t("noProfileTitle")}
        description={t("noProfileDesc")}
      />
    );
  }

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
          {t("boundaryTitle")}
        </AlertTitle>
        <AlertDescription>{t("boundaryBody")}</AlertDescription>
      </Alert>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings className="h-4 w-4 text-[#135e50]" />
            {t("policyCardTitle")}
          </CardTitle>
          <CardDescription>{t("policyCardDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="set-cancel">{t("cancelHoursLabel")}</Label>
                <Input
                  id="set-cancel"
                  type="number"
                  min={0}
                  max={72}
                  value={cancelHours}
                  onChange={(e) => setCancelHours(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="set-resched">{t("rescheduleHoursLabel")}</Label>
                <Input
                  id="set-resched"
                  type="number"
                  min={0}
                  max={72}
                  value={rescheduleHours}
                  onChange={(e) => setRescheduleHours(e.target.value)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#f8fafc] px-3 py-2.5 text-xs text-[#253342]">
              <input
                type="checkbox"
                checked={confidentialityAck}
                onChange={(e) => setConfidentialityAck(e.target.checked)}
              />
              <span>{t("confidentialityCheckbox")}</span>
            </label>

            <Button type="submit" disabled={saving}>
              <Save className="mr-1.5 h-4 w-4" />
              {saving ? t("saving") : t("saveButton")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
