"use client";

import * as React from "react";
import { Download, LogOut, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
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
import { useWellnessStore } from "./wellness-store";

export function PrivacySettingsView() {
  const t = useTranslations("wellnessApp.settings");
  const locale = useLocale();
  const router = useRouter();
  const { pushToast } = useToast();
  const {
    mode,
    aiMemoryOptIn,
    setAiMemoryOptIn,
    wipeAiMemory,
    clearLocalPreview,
  } = useWellnessStore();

  const [deleteText, setDeleteText] = React.useState("");
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const handleToggleMemory = async (checked: boolean) => {
    setBusyAction("memory");
    try {
      await setAiMemoryOptIn(checked);
      pushToast({
        title: checked ? t("memoryOnToast") : t("memoryOffToast"),
        tone: "success",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleWipeMemory = async () => {
    setBusyAction("wipe");
    try {
      await wipeAiMemory();
      pushToast({ title: t("memoryWipedToast"), tone: "success" });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogoutEverywhere = async () => {
    setBusyAction("logout");
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "global" }),
      });
      pushToast({ title: t("loggedOutToast"), tone: "success" });
      router.push("/auth/login");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    if (deleteText.trim() !== "DELETE") {
      setDeleteError(t("confirmDeletePrompt"));
      return;
    }

    setBusyAction("delete");
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE", locale }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setDeleteError(json.message ?? t("deleteError"));
        return;
      }

      if (mode === "local_preview") {
        clearLocalPreview();
      }
      pushToast({ title: t("accountDeletedToast"), tone: "success" });
      router.push("/");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("pageSubtitle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* AI Memory Opt-In & Isolation */}
        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              {t("memoryTitle")}
            </CardTitle>
            <CardDescription>{t("memoryDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-[#f8fafc] p-4 text-sm text-[#090d12]">
              <Checkbox
                checked={aiMemoryOptIn}
                onChange={(e) => handleToggleMemory(e.target.checked)}
                disabled={busyAction === "memory"}
                className="mt-0.5"
              />
              <span>{t("memoryToggleLabel")}</span>
            </label>

            <Button
              type="button"
              variant="outline"
              onClick={handleWipeMemory}
              disabled={busyAction === "wipe"}
            >
              {t("wipeMemoryButton")}
            </Button>
          </CardContent>
        </Card>

        {/* Export Data & Sessions */}
        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              {t("sessionsTitle")}
            </CardTitle>
            <CardDescription>{t("sessionsDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <a
              href="/api/app/export"
              download="aaroh-wellness-export.json"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-[#090d12] hover:bg-stone-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t("exportDataButton")}</span>
            </a>

            <Button
              type="button"
              variant="outline"
              onClick={handleLogoutEverywhere}
              disabled={busyAction === "logout"}
              className="w-full gap-2"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t("logoutEverywhereButton")}</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Account Deletion Workflow */}
      <Card className="border-rose-200 bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-rose-900">
            {t("deleteTitle")}
          </CardTitle>
          <CardDescription>{t("deleteDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="crisis" className="mb-4">
            <AlertTitle>{t("deleteWarningTitle")}</AlertTitle>
            <AlertDescription>{t("deleteWarningBody")}</AlertDescription>
          </Alert>

          <form
            onSubmit={handleDeleteAccount}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="grow">
              <FormField id="delete-confirm" label={t("confirmDeleteLabel")}>
                <Input
                  id="delete-confirm"
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  placeholder="DELETE"
                />
              </FormField>
            </div>
            <Button
              type="submit"
              disabled={busyAction === "delete"}
              className="gap-2 bg-rose-700 text-white hover:bg-rose-800"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t("deleteAccountButton")}</span>
            </Button>
          </form>

          {deleteError && (
            <p className="mt-2 text-xs font-medium text-rose-700">
              {deleteError}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
