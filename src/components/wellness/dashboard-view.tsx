"use client";

import * as React from "react";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  NotebookPen,
  Sparkles,
  Wind,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buildUserWellnessRecommendations } from "@/modules/wellness";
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
import { FormField, Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { MoodTrendChart } from "./mood-trend-chart";
import { useWellnessStore } from "./wellness-store";

export function DashboardView() {
  const t = useTranslations("wellnessApp.dashboard");
  const { pushToast } = useToast();
  const {
    displayName,
    checkIns,
    moods,
    journals,
    assessments,
    appointmentsEnabled,
    saveCheckIn,
  } = useWellnessStore();

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayExisting = checkIns.find((c) => c.checkInDate === todayIso);

  const [moodScore, setMoodScore] = React.useState(
    todayExisting?.moodScore ?? 3
  );
  const [energyLevel, setEnergyLevel] = React.useState(
    todayExisting?.energyLevel ?? 3
  );
  const [stressLevel, setStressLevel] = React.useState(
    todayExisting?.stressLevel ?? 3
  );
  const [sleepHours, setSleepHours] = React.useState(
    String(todayExisting?.sleepHours ?? 7)
  );
  const [intentionNote, setIntentionNote] = React.useState(
    todayExisting?.intentionNote ?? ""
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!todayExisting) return;
    setMoodScore(todayExisting.moodScore);
    setEnergyLevel(todayExisting.energyLevel);
    setStressLevel(todayExisting.stressLevel);
    setSleepHours(String(todayExisting.sleepHours));
    setIntentionNote(todayExisting.intentionNote);
  }, [todayExisting]);

  const recommendations = React.useMemo(
    () =>
      buildUserWellnessRecommendations({
        checkIns,
        moods,
        assessments,
        journalCount: journals.length,
      }),
    [checkIns, moods, assessments, journals.length]
  );

  const handleSaveCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveCheckIn({
        checkInDate: todayIso,
        moodScore,
        energyLevel,
        stressLevel,
        sleepHours: Number(sleepHours) || 7,
        intentionNote,
      });
      pushToast({ title: t("checkInSaved"), tone: "success" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Calm Welcome */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs sm:p-8">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#135e50] uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#090d12] sm:text-3xl">
            {t("greeting", { name: displayName })}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#253342]">
            {t("subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/app/companion"
            className="inline-flex items-center gap-2 rounded-full bg-[#090d12] px-4 py-2 text-xs font-semibold text-[#f5cd47] hover:bg-[#1a2430]"
          >
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("quickCompanion")}</span>
          </Link>
          <Link
            href="/app/exercises"
            className="inline-flex items-center gap-2 rounded-full bg-[#135e50] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f4b40]"
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("quickBreathe")}</span>
          </Link>
          <Link
            href="/app/journal"
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#090d12] hover:bg-stone-50"
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("quickJournal")}</span>
          </Link>
        </div>
      </div>

      {/* Main 2-column workspace: Daily Check-In + Recommendations & Mini Trend */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Daily Check-In */}
        <Card className="border-stone-200 bg-white lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl font-semibold">
                {t("checkInTitle")}
              </CardTitle>
              {todayExisting && (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {t("checkedInToday")}
                </Badge>
              )}
            </div>
            <CardDescription>{t("checkInDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveCheckIn} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id="ci-mood" label={t("moodLabel")}>
                  <select
                    id="ci-mood"
                    value={moodScore}
                    onChange={(e) => setMoodScore(Number(e.target.value))}
                    className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-[#090d12]"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="ci-energy" label={t("energyLabel")}>
                  <select
                    id="ci-energy"
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(Number(e.target.value))}
                    className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-[#090d12]"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="ci-stress" label={t("stressLabel")}>
                  <select
                    id="ci-stress"
                    value={stressLevel}
                    onChange={(e) => setStressLevel(Number(e.target.value))}
                    className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-[#090d12]"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField id="ci-sleep" label={t("sleepLabel")}>
                <Input
                  id="ci-sleep"
                  type="number"
                  step="0.5"
                  min={0}
                  max={24}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                />
              </FormField>

              <FormField id="ci-note" label={t("intentionLabel")}>
                <Textarea
                  id="ci-note"
                  rows={2}
                  value={intentionNote}
                  onChange={(e) => setIntentionNote(e.target.value)}
                  placeholder={t("intentionPlaceholder")}
                />
              </FormField>

              <Button type="submit" disabled={saving} className="w-full">
                {saving ? t("saving") : t("saveCheckIn")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right column: Real-data recommendations + 7-day trend */}
        <div className="space-y-6 lg:col-span-6">
          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 text-[#135e50]"
                  aria-hidden="true"
                />
                <CardTitle className="text-lg font-semibold">
                  {t("recommendationsTitle")}
                </CardTitle>
              </div>
              <CardDescription>{t("recommendationsDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-[#f8fafc] p-4"
                >
                  <div>
                    <Badge
                      variant={
                        rec.priority === "urgent"
                          ? "crisis"
                          : rec.priority === "high"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {t(`recReasons.${rec.reasonKey}.tag`)}
                    </Badge>
                    <p className="mt-1.5 text-sm font-medium text-[#090d12]">
                      {t(`recReasons.${rec.reasonKey}.title`)}
                    </p>
                  </div>
                  <Link
                    href={rec.actionHref}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#090d12] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a2430]"
                  >
                    <span>{t("openAction")}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">
                  {t("weeklyTrendTitle")}
                </CardTitle>
                <Link
                  href="/app/mood"
                  className="text-xs font-medium text-[#135e50] underline underline-offset-2"
                >
                  {t("viewFullMood")}
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <MoodTrendChart moods={moods} days={7} />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Honest Appointments Feature-Flag Notice */}
      {!appointmentsEnabled && (
        <Alert variant="info">
          <AlertTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            {t("appointmentsOffTitle")}
          </AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{t("appointmentsOffBody")}</span>
            <Link
              href="/app/appointments"
              className="font-semibold text-[#135e50] underline underline-offset-2"
            >
              {t("appointmentsLink")}
            </Link>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
