"use client";

import * as React from "react";
import { Lock, Save, UserCheck } from "lucide-react";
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
import {
  PRACTICE_AREA_OPTIONS,
  SUPPORTED_PRACTICE_LANGUAGES,
  SUPPORTED_SESSION_FORMATS,
} from "@/modules/professional/validators";
import type {
  ProfessionalProfileRecord,
  SessionFormat,
} from "@/modules/professional/types";

export function ProfessionalProfileView() {
  const t = useTranslations("professionalPortal.profile");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [profile, setProfile] =
    React.useState<ProfessionalProfileRecord | null>(null);
  const [headline, setHeadline] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [specialization, setSpecialization] = React.useState("");
  const [practiceAreas, setPracticeAreas] = React.useState<string[]>([]);
  const [languages, setLanguages] = React.useState<string[]>(["en"]);
  const [sessionFormats, setSessionFormats] = React.useState<SessionFormat[]>([
    "video",
  ]);
  const [timezone, setTimezone] = React.useState("Asia/Kolkata");
  const [isPubliclyListed, setIsPubliclyListed] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const loadProfile = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/professional/profile");
      const json = await res.json();
      if (res.ok && json.profile) {
        const p = json.profile as ProfessionalProfileRecord;
        setProfile(p);
        setHeadline(p.headline);
        setBio(p.bio);
        setSpecialization(p.specialization);
        setPracticeAreas(p.practiceAreas);
        setLanguages(p.languages);
        setSessionFormats(p.sessionFormats);
        setTimezone(p.timezone);
        setIsPubliclyListed(p.isPubliclyListed);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const toggleArr = <T extends string>(
    list: T[],
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    val: T
  ) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/professional/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline,
          bio,
          specialization,
          practiceAreas:
            practiceAreas.length > 0 ? practiceAreas : [PRACTICE_AREA_OPTIONS[0]],
          languages: languages.length > 0 ? languages : ["en"],
          sessionFormats:
            sessionFormats.length > 0 ? sessionFormats : ["video"],
          timezone,
          cancellationNoticeHours: profile.cancellationNoticeHours,
          rescheduleNoticeHours: profile.rescheduleNoticeHours,
          mentorshipOptIn: profile.mentorshipOptIn,
          confidentialityAcknowledged: profile.confidentialityAcknowledged,
          isPubliclyListed,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastSaved"), tone: "success" });
        await loadProfile();
      } else {
        pushToast({
          title: json.message ?? "Could not save profile.",
          tone: "warning",
        });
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

  const approved = profile.verificationStatus === "approved";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge variant="neutral">{t("badge")}</Badge>
          <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-[#253342]">{t("subtitle")}</p>
        </div>
        <Badge variant={approved ? "success" : "warning"}>
          {profile.verificationStatus}
        </Badge>
      </div>

      {!approved && (
        <Alert variant="warning">
          <AlertTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            {t("hiddenUntilApprovedTitle")}
          </AlertTitle>
          <AlertDescription>{t("hiddenUntilApprovedBody")}</AlertDescription>
        </Alert>
      )}

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCheck className="h-4 w-4 text-[#135e50]" />
            {profile.displayName}
          </CardTitle>
          <CardDescription>
            {profile.registrationCouncil} · {profile.licenseReference}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-headline">{t("fieldHeadline")}</Label>
                <Input
                  id="prof-headline"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="prof-spec">{t("fieldSpec")}</Label>
                <Input
                  id="prof-spec"
                  required
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="prof-tz">{t("fieldTimezone")}</Label>
                <Input
                  id="prof-tz"
                  required
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="prof-bio">{t("fieldBio")}</Label>
              <Textarea
                id="prof-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs font-semibold text-[#090d12]">
                {t("fieldPracticeAreas")}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {PRACTICE_AREA_OPTIONS.map((area) => (
                  <Button
                    key={area}
                    type="button"
                    size="sm"
                    variant={
                      practiceAreas.includes(area) ? "default" : "outline"
                    }
                    onClick={() =>
                      toggleArr(practiceAreas, setPracticeAreas, area)
                    }
                  >
                    {area}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#090d12]">
                {t("fieldLanguages")}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {SUPPORTED_PRACTICE_LANGUAGES.map((lang) => (
                  <Button
                    key={lang}
                    type="button"
                    size="sm"
                    variant={languages.includes(lang) ? "default" : "outline"}
                    onClick={() => toggleArr(languages, setLanguages, lang)}
                  >
                    {lang.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#090d12]">
                {t("fieldFormats")}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {SUPPORTED_SESSION_FORMATS.map((fmt) => (
                  <Button
                    key={fmt}
                    type="button"
                    size="sm"
                    variant={sessionFormats.includes(fmt) ? "default" : "outline"}
                    onClick={() =>
                      toggleArr(sessionFormats, setSessionFormats, fmt)
                    }
                  >
                    {fmt}
                  </Button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#f8fafc] px-3 py-2.5 text-xs text-[#253342]">
              <input
                type="checkbox"
                disabled={!approved}
                checked={isPubliclyListed}
                onChange={(e) => setIsPubliclyListed(e.target.checked)}
              />
              <span>{t("publicDirectoryToggle")}</span>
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
