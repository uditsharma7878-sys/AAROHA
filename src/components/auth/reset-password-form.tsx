"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function ResetPasswordCard({
  hasRecoverySession,
}: {
  hasRecoverySession: boolean;
}) {
  const t = useTranslations("public.auth");
  const locale = useLocale();
  const { pushToast } = useToast();

  const [email, setEmail] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
      };
      if (res.ok && json.ok) {
        pushToast({ title: t("resetEmailSent"), tone: "success" });
        setStatusMessage(t("resetEmailSent"));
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

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
      };
      if (res.ok && json.ok) {
        pushToast({ title: t("passwordUpdated"), tone: "success" });
        setStatusMessage(t("passwordUpdated"));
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
    <Card className="mx-auto w-full max-w-md border-[#090d12]/15 bg-white">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold text-[#090d12]">
          {t("resetTitle")}
        </CardTitle>
        <CardDescription>{t("resetSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasRecoverySession ? (
          <form onSubmit={handleRequestReset} className="space-y-4" noValidate>
            <FormField id="reset-email" label={t("emailLabel")}>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>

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
              {t("resetSubmit")}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={handleUpdatePassword}
            className="space-y-4"
            noValidate
          >
            <FormField
              id="reset-new-password"
              label={t("newPasswordLabel")}
              hint={t("passwordHint")}
            >
              <Input
                id="reset-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </FormField>

            {errorMessage && (
              <Alert variant="crisis">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}
            {statusMessage && (
              <Alert variant="success">
                <AlertDescription>{statusMessage}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {t("updatePasswordSubmit")}
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-[#253342]">
          <Link
            href="/auth/login"
            className="font-medium text-[#090d12] underline underline-offset-2"
          >
            {t("loginLink")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
