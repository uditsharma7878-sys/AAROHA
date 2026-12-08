"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, HeartHandshake } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  type AssessmentKey,
  FREQUENCY_OPTIONS,
  NON_DIAGNOSTIC_ASSESSMENTS,
  type ReflectionBand,
} from "@/modules/wellness";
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
import { useToast } from "@/components/ui/toast";
import { useWellnessStore } from "./wellness-store";

export function AssessmentsView() {
  const t = useTranslations("wellnessApp.assessments");
  const locale = useLocale() as AppLocale;
  const { pushToast } = useToast();
  const { assessments, submitAssessment } = useWellnessStore();

  const [activeKey, setActiveKey] =
    React.useState<AssessmentKey>("stress_load");
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [latestResult, setLatestResult] = React.useState<{
    totalScore: number;
    band: ReflectionBand;
  } | null>(null);

  const activeDef =
    NON_DIAGNOSTIC_ASSESSMENTS.find((item) => item.key === activeKey) ??
    NON_DIAGNOSTIC_ASSESSMENTS[0]!;

  const handleSelectAssessment = (key: AssessmentKey) => {
    setActiveKey(key);
    setAnswers({});
    setLatestResult(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const saved = await submitAssessment(activeKey, answers);
      if (saved) {
        setLatestResult({ totalScore: saved.totalScore, band: saved.band });
        pushToast({ title: t("savedToast"), tone: "success" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#253342]">
          {t("pageSubtitle")}
        </p>
      </div>

      <Alert variant="warning">
        <AlertTitle>{t("globalDisclaimerTitle")}</AlertTitle>
        <AlertDescription>{t("globalDisclaimerBody")}</AlertDescription>
      </Alert>

      {/* Assessment Picker */}
      <div className="flex flex-wrap gap-2">
        {NON_DIAGNOSTIC_ASSESSMENTS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleSelectAssessment(item.key)}
            aria-pressed={item.key === activeKey}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              item.key === activeKey
                ? "border-[#135e50] bg-[#135e50] text-white"
                : "border-stone-300 bg-white text-[#090d12] hover:bg-stone-50"
            }`}
          >
            {item.title[locale]}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-stone-200 bg-white lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">
              {activeDef.title[locale]}
            </CardTitle>
            <CardDescription>{activeDef.purpose[locale]}</CardDescription>
            <p className="mt-2 rounded-xl bg-[#f8fafc] px-3 py-2 text-xs text-[#253342]">
              {activeDef.disclaimer[locale]}
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {activeDef.questions.map((q, idx) => (
                <fieldset
                  key={q.id}
                  className="space-y-2.5 rounded-2xl border border-stone-200 p-4"
                >
                  <legend className="px-1 text-sm font-medium text-[#090d12]">
                    {`${idx + 1}. ${q.prompt[locale]}`}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {FREQUENCY_OPTIONS.map((opt) => {
                      const selected = (answers[q.id] ?? 0) === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt.value,
                            }))
                          }
                          aria-pressed={selected}
                          className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            selected
                              ? "border-[#090d12] bg-[#090d12] text-[#f5cd47]"
                              : "border-stone-200 bg-[#f8fafc] text-[#253342] hover:bg-stone-100"
                          }`}
                        >
                          {opt.label[locale]}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? t("submitting") : t("submitButton")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5 lg:col-span-5">
          {latestResult && (
            <Card className="border-[#135e50]/30 bg-white">
              <CardHeader>
                <Badge
                  variant={
                    latestResult.band === "heavy"
                      ? "crisis"
                      : latestResult.band === "elevated"
                        ? "warning"
                        : "success"
                  }
                  className="w-fit"
                >
                  {t(`bands.${latestResult.band}.label`)}
                </Badge>
                <CardTitle className="pt-2 text-lg font-semibold">
                  {t(`bands.${latestResult.band}.title`, {
                    score: latestResult.totalScore,
                    max: activeDef.maxScore,
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-[#253342]">
                  {t(`bands.${latestResult.band}.guidance`)}
                </p>

                {latestResult.band !== "steady" ? (
                  <Alert
                    variant={
                      latestResult.band === "heavy" ? "crisis" : "warning"
                    }
                  >
                    <AlertTitle className="flex items-center gap-1.5 text-xs uppercase">
                      <AlertTriangle
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      {t("referralTitle")}
                    </AlertTitle>
                    <AlertDescription className="space-y-2 text-xs">
                      <p>{t("referralBody")}</p>
                      <Link
                        href="/crisis"
                        className="inline-flex items-center gap-1.5 font-semibold underline"
                      >
                        <HeartHandshake
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {t("openCrisisLink")}
                      </Link>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#135e50]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t("steadyFooter")}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                {t("recentHistoryTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assessments.length === 0 ? (
                <p className="text-xs text-[#4d5e68]">{t("noHistory")}</p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {assessments.slice(0, 6).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#f8fafc] px-3 py-2"
                    >
                      <span className="font-medium text-[#090d12]">
                        {item.assessmentKey} · {item.totalScore}
                      </span>
                      <Badge
                        variant={
                          item.band === "heavy"
                            ? "crisis"
                            : item.band === "elevated"
                              ? "warning"
                              : "success"
                        }
                      >
                        {t(`bands.${item.band}.label`)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
