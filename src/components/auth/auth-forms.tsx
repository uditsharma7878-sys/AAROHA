"use client";

import * as React from "react";
import { z } from "zod";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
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

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
});

const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  birthYear: z.coerce.number().int().min(1900).max(new Date().getFullYear()),
  confirmed18Plus: z.boolean(),
  acceptedConsents: z.boolean().refine((v) => v === true),
});

export function LoginFormCard() {
  const t = useTranslations("public.auth");
  const router = useRouter();
  const { pushToast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setStatusMessage(t("supabaseNotConfigured"));
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
    if (error) {
      setErrorMessage(error.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMessage(t("invalidCredentialsFormat"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
        redirectTo?: string;
      };

      if (res.ok && json.ok) {
        pushToast({ title: t("loginSuccess"), tone: "success" });
        setStatusMessage(t("loginSuccess"));
        if (json.redirectTo) {
          router.push("/app");
        }
      } else if (json.code === "SUPABASE_NOT_CONFIGURED") {
        setStatusMessage(t("supabaseNotConfigured"));
      } else {
        setErrorMessage(json.message ?? t("invalidCredentialsFormat"));
      }
    } catch {
      setErrorMessage(t("invalidCredentialsFormat"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-md border-stone-200/90 bg-white">
      <CardHeader>
        <CardTitle className="text-2xl font-light">{t("loginTitle")}</CardTitle>
        <CardDescription>{t("loginSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <Alert variant="info">
          <AlertDescription>{t("noSmsNotice")}</AlertDescription>
        </Alert>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleGoogleSignIn}
        >
          {t("googleButton")}
        </Button>

        <div className="relative flex items-center py-1">
          <div className="grow border-t border-stone-200" />
          <span className="mx-3 text-xs text-stone-500 uppercase">
            {t("orDivider")}
          </span>
          <div className="grow border-t border-stone-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField id="login-email" label={t("emailLabel")}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormField>

          <FormField id="login-password" label={t("passwordLabel")}>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </FormField>

          <div className="flex justify-end">
            <Link
              href="/auth/reset-password"
              className="text-xs font-medium text-[#1c3847] underline underline-offset-2 hover:text-[#135e50]"
            >
              {t("forgotPasswordLink")}
            </Link>
          </div>

          {errorMessage && (
            <Alert variant="crisis">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {statusMessage && (
            <Alert variant="warning">
              <AlertDescription>{statusMessage}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {t("loginSubmit")}
          </Button>
        </form>

        <p className="text-center text-sm text-[#4d5e68]">
          {t("noAccountPrompt")}{" "}
          <Link
            href="/auth/register"
            className="font-medium text-[#1c3847] underline underline-offset-2"
          >
            {t("registerLink")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function RegisterFormCard() {
  const t = useTranslations("public.auth");
  const locale = useLocale();
  const { pushToast } = useToast();

  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [birthYear, setBirthYear] = React.useState("1998");
  const [confirmed18Plus, setConfirmed18Plus] = React.useState(false);
  const [acceptedConsents, setAcceptedConsents] = React.useState(false);
  const [under18Blocked, setUnder18Blocked] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnder18Blocked(false);
    setErrorMessage(null);
    setStatusMessage(null);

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

    const parsed = registerSchema.safeParse({
      displayName,
      email,
      password,
      birthYear,
      confirmed18Plus,
      acceptedConsents,
    });

    if (!parsed.success) {
      setErrorMessage(t("invalidRegisterFormat"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          locale,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
      };

      if (res.ok && json.ok) {
        pushToast({ title: t("verifyEmailSent"), tone: "success" });
        setStatusMessage(t("verifyEmailSent"));
      } else if (json.code === "UNDER_18_NOT_ELIGIBLE") {
        setUnder18Blocked(true);
      } else if (json.code === "SUPABASE_NOT_CONFIGURED") {
        setStatusMessage(t("supabaseNotConfigured"));
      } else {
        setErrorMessage(json.message ?? t("invalidRegisterFormat"));
      }
    } catch {
      setErrorMessage(t("invalidRegisterFormat"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-md border-stone-200/90 bg-white">
      <CardHeader>
        <CardTitle className="text-2xl font-light">
          {t("registerTitle")}
        </CardTitle>
        <CardDescription>{t("registerSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {under18Blocked && (
          <Alert variant="crisis">
            <AlertTitle>{t("under18Title")}</AlertTitle>
            <AlertDescription>
              {t("under18Body")}{" "}
              <Link href="/crisis" className="font-semibold underline">
                {t("under18CrisisLink")}
              </Link>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField id="reg-name" label={t("nameLabel")}>
            <Input
              id="reg-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </FormField>

          <FormField id="reg-email" label={t("emailLabel")}>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormField>

          <FormField
            id="reg-password"
            label={t("passwordLabel")}
            hint={t("passwordHint")}
          >
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </FormField>

          <FormField
            id="reg-birth-year"
            label={t("birthYearLabel")}
            hint={t("birthYearHint")}
          >
            <Input
              id="reg-birth-year"
              type="number"
              min={1900}
              max={new Date().getFullYear()}
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              required
            />
          </FormField>

          <label className="flex items-start gap-2.5 text-sm text-[#16232b]">
            <Checkbox
              checked={confirmed18Plus}
              onChange={(e) => setConfirmed18Plus(e.target.checked)}
              className="mt-0.5"
            />
            <span>{t("confirm18Label")}</span>
          </label>

          <label className="flex items-start gap-2.5 text-sm text-[#16232b]">
            <Checkbox
              checked={acceptedConsents}
              onChange={(e) => setAcceptedConsents(e.target.checked)}
              className="mt-0.5"
            />
            <span>{t("acceptConsentLabel")}</span>
          </label>

          {errorMessage && (
            <Alert variant="crisis">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {statusMessage && (
            <Alert variant="warning">
              <AlertDescription>{statusMessage}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {t("registerSubmit")}
          </Button>
        </form>

        <p className="text-center text-sm text-[#4d5e68]">
          {t("hasAccountPrompt")}{" "}
          <Link
            href="/auth/login"
            className="font-medium text-[#1c3847] underline underline-offset-2"
          >
            {t("loginLink")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
