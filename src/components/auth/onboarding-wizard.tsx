"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { evaluateLaunchAgeEligibility } from "@/modules/auth";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox, FormField, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const LOCAL_ONBOARDING_KEY = "aaroh_onboarding_preview_v1";

export function OnboardingWizard({
  initialDisplayName,
  supabaseConfigured,
}: {
  initialDisplayName: string;
  supabaseConfigured: boolean;
}) {
  const t = useTranslations("onboarding");
  const tAuth = useTranslations("public.auth");
  const locale = useLocale() as "en" | "hi" | "mr";
  const router = useRouter();
  const { pushToast } = useToast();

  const [displayName, setDisplayName] = React.useState(initialDisplayName);
  const [preferredLocale, setPreferredLocale] = React.useState<
    "en" | "hi" | "mr"
  >(locale);
  const [birthYear, setBirthYear] = React.useState("1997");
  const [confirmed18Plus, setConfirmed18Plus] = React.useState(false);
  const [acceptTerms, setAcceptTerms] = React.useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = React.useState(false);
  const [acceptNonClinical, setAcceptNonClinical] = React.useState(false);
  const [aiMemoryOptIn, setAiMemoryOptIn] = React.useState(false);

  const [under18Blocked, setUnder18Blocked] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnder18Blocked(false);
    setErrorMessage(null);

    const parsedYear = Number(birthYear);
    if (Number.isInteger(parsedYear)) {
      const eligibility = evaluateLaunchAgeEligibility(
        parsedYear,
        confirmed18Plus
      );
      if (!eligibility.eligible) {
        setUnder18Blocked(true);
        return;
      }
    }

    if (
      displayName.trim().length < 2 ||
      !acceptTerms ||
      !acceptPrivacy ||
      !acceptNonClinical
    ) {
      setErrorMessage(t("missingRequired"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          preferredLocale,
          birthYear: parsedYear,
          confirmed18Plus,
          acceptTerms,
          acceptPrivacy,
          acceptNonClinical,
          aiMemoryOptIn,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
        mode?: string;
      };

      if (res.ok && json.ok) {
        if (json.mode === "local_preview") {
          try {
            window.localStorage.setItem(
              LOCAL_ONBOARDING_KEY,
              JSON.stringify({
                displayName: displayName.trim(),
                preferredLocale,
                aiMemoryOptIn,
                onboardedAt: new Date().toISOString(),
              })
            );
          } catch {
            // ignore storage limits
          }
        }
        pushToast({ title: t("completedToast"), tone: "success" });
        router.push("/app", { locale: preferredLocale });
      } else if (json.code === "UNDER_18_NOT_ELIGIBLE") {
        setUnder18Blocked(true);
      } else {
        setErrorMessage(json.message ?? t("missingRequired"));
      }
    } catch {
      setErrorMessage(t("missingRequired"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-2xl border-[#090d12]/15 bg-white shadow-sm">
      <CardHeader>
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#e8eff3] px-3 py-1 text-xs font-medium text-[#135e50]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t("badge")}</span>
        </div>
        <CardTitle className="pt-2 text-2xl font-semibold text-[#090d12]">
          {t("title")}
        </CardTitle>
        <CardDescription>{t("subtitle")}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {!supabaseConfigured && (
          <Alert variant="info">
            <AlertDescription>{t("previewNotice")}</AlertDescription>
          </Alert>
        )}

        {under18Blocked && (
          <Alert variant="crisis">
            <AlertTitle>{tAuth("under18Title")}</AlertTitle>
            <AlertDescription>
              {tAuth("under18Body")}{" "}
              <Link href="/crisis" className="font-semibold underline">
                {tAuth("under18CrisisLink")}
              </Link>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="onb-name" label={t("nameLabel")}>
              <Input
                id="onb-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </FormField>

            <FormField id="onb-birth-year" label={tAuth("birthYearLabel")}>
              <Input
                id="onb-birth-year"
                type="number"
                min={1900}
                max={new Date().getFullYear()}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                required
              />
            </FormField>
          </div>

          {/* Step 2: Language selection */}
          <fieldset className="space-y-2 rounded-2xl border border-stone-200 bg-[#f8fafc] p-4">
            <legend className="px-1 text-xs font-semibold tracking-wider text-[#253342] uppercase">
              {t("languageLegend")}
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["en", "English"],
                  ["hi", "हिन्दी"],
                  ["mr", "मराठी"],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setPreferredLocale(code)}
                  aria-pressed={preferredLocale === code}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none ${
                    preferredLocale === code
                      ? "border-[#090d12] bg-[#090d12] text-[#f5cd47]"
                      : "border-stone-300 bg-white text-[#090d12] hover:bg-stone-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Step 3: Explicit 18+ and DPDP Consent Toggles */}
          <fieldset className="space-y-3 rounded-2xl border border-stone-200 p-4">
            <legend className="px-1 text-xs font-semibold tracking-wider text-[#253342] uppercase">
              {t("consentLegend")}
            </legend>

            <label className="flex items-start gap-2.5 text-sm text-[#090d12]">
              <Checkbox
                checked={confirmed18Plus}
                onChange={(e) => setConfirmed18Plus(e.target.checked)}
                className="mt-0.5"
              />
              <span>{tAuth("confirm18Label")}</span>
            </label>

            <label className="flex items-start gap-2.5 text-sm text-[#090d12]">
              <Checkbox
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>{t("acceptTermsLabel")}</span>
            </label>

            <label className="flex items-start gap-2.5 text-sm text-[#090d12]">
              <Checkbox
                checked={acceptPrivacy}
                onChange={(e) => setAcceptPrivacy(e.target.checked)}
                className="mt-0.5"
              />
              <span>{t("acceptPrivacyLabel")}</span>
            </label>

            <label className="flex items-start gap-2.5 text-sm text-[#090d12]">
              <Checkbox
                checked={acceptNonClinical}
                onChange={(e) => setAcceptNonClinical(e.target.checked)}
                className="mt-0.5"
              />
              <span>{t("acceptNonClinicalLabel")}</span>
            </label>

            <div className="mt-2 rounded-xl border border-[#135e50]/25 bg-[#e8f4f1] p-3">
              <label className="flex items-start gap-2.5 text-sm text-[#090d12]">
                <Checkbox
                  checked={aiMemoryOptIn}
                  onChange={(e) => setAiMemoryOptIn(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong>{t("aiMemoryTitle")}</strong> — {t("aiMemoryDesc")}
                </span>
              </label>
            </div>
          </fieldset>

          {errorMessage && (
            <Alert variant="crisis">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? t("saving") : t("submit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
