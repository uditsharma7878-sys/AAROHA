"use client";

import * as React from "react";
import { Bell, CheckCircle2, FileUp, ShieldCheck, Upload } from "lucide-react";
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
  InternshipApplicationRecord,
  InternshipNotificationRecord,
} from "@/modules/internship/types";

export function OverviewApplicationView() {
  const t = useTranslations("internshipPortal.overview");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [application, setApplication] =
    React.useState<InternshipApplicationRecord | null>(null);
  const [notifications, setNotifications] = React.useState<
    InternshipNotificationRecord[]
  >([]);
  const [flags, setFlags] = React.useState({
    mentorship: false,
    certificates: false,
  });

  const [applicantName, setApplicantName] = React.useState("");
  const [institution, setInstitution] = React.useState("");
  const [degreeProgram, setDegreeProgram] = React.useState("");
  const [yearOfStudy, setYearOfStudy] = React.useState("3rd Year B.A. / B.Sc.");
  const [statementSummary, setStatementSummary] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [uploading, setUploading] = React.useState(false);

  const loadState = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/internship/application");
      const json = await res.json();
      if (res.ok) {
        setApplication(json.application ?? null);
        setNotifications(json.notifications ?? []);
        if (json.flags) setFlags(json.flags);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadState();
  }, [loadState]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/internship/application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName,
          institution,
          degreeProgram,
          yearOfStudy,
          statementSummary,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastApplied"), tone: "success" });
        await loadState();
      } else {
        pushToast({
          title: json.message ?? "Could not submit application.",
          tone: "warning",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !application) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("applicationId", application.id);
      const res = await fetch("/api/internship/documents", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastDocUploaded"), tone: "success" });
        setSelectedFile(null);
        await loadState();
      } else {
        pushToast({
          title: json.message ?? "Document upload failed.",
          tone: "warning",
        });
      }
    } finally {
      setUploading(false);
    }
  };

  const handleOpenMyDoc = async () => {
    if (!application?.documentPath) return;
    const res = await fetch(
      `/api/internship/documents?path=${encodeURIComponent(application.documentPath)}`
    );
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.signedUrl) {
      window.open(json.signedUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleWithdraw = async () => {
    if (!application) return;
    const res = await fetch("/api/internship/application", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "withdraw_application",
        applicationId: application.id,
      }),
    });
    if (res.ok) {
      pushToast({ title: t("toastWithdrawn"), tone: "success" });
      await loadState();
    }
  };

  const handleMarkRead = async (notificationId: string) => {
    const res = await fetch("/api/internship/application", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "mark_notification_read",
        notificationId,
      }),
    });
    if (res.ok) await loadState();
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#253342]">
          {t("subtitle")}
        </p>
      </div>

      <Alert variant="info">
        <AlertTitle>{t("privacyTitle")}</AlertTitle>
        <AlertDescription>{t("privacyBody")}</AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">{t("appSectionTitle")}</CardTitle>
              <CardDescription>{t("appSectionDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
              ) : application && application.status !== "withdrawn" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#f8fafc] p-4">
                    <div>
                      <div className="font-semibold text-[#090d12]">
                        {application.applicantName}
                      </div>
                      <div className="text-xs text-[#4d5e68]">
                        {application.institution} · {application.degreeProgram} (
                        {application.yearOfStudy})
                      </div>
                    </div>
                    <Badge
                      variant={
                        application.status === "approved"
                          ? "success"
                          : application.status === "rejected"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {application.status}
                    </Badge>
                  </div>

                  <p className="text-sm text-[#253342]">
                    {application.statementSummary}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                      <div className="font-semibold text-[#090d12]">
                        {t("batchLabel")}
                      </div>
                      <div className="mt-1 text-[#253342]">
                        {application.batchCode ?? t("notAssignedYet")}
                      </div>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                      <div className="font-semibold text-[#090d12]">
                        {t("mentorLabel")}
                      </div>
                      <div className="mt-1 text-[#253342]">
                        {application.mentorLabel ?? t("notAssignedYet")}
                      </div>
                    </div>
                  </div>

                  {application.reviewNote && (
                    <Alert variant="info">
                      <AlertTitle>{t("reviewerNoteTitle")}</AlertTitle>
                      <AlertDescription>{application.reviewNote}</AlertDescription>
                    </Alert>
                  )}

                  {/* Private Academic Document Upload */}
                  <div className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#090d12]">
                          <ShieldCheck className="h-4 w-4 text-[#135e50]" />
                          {t("docUploadTitle")}
                        </div>
                        <p className="mt-0.5 text-xs text-[#4d5e68]">
                          {t("docUploadHint")}
                        </p>
                      </div>
                      {application.documentPath && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleOpenMyDoc}
                        >
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-[#135e50]" />
                          {t("viewUploadedDoc")}
                        </Button>
                      )}
                    </div>

                    <form
                      onSubmit={handleUploadDoc}
                      className="mt-3 flex flex-wrap items-center gap-2"
                    >
                      <input
                        id="intern-doc-input"
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                        onChange={(e) =>
                          setSelectedFile(e.target.files?.[0] ?? null)
                        }
                        className="text-xs text-[#253342]"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={!selectedFile || uploading}
                      >
                        <Upload className="mr-1 h-3.5 w-3.5" />
                        {uploading ? t("uploading") : t("uploadDocButton")}
                      </Button>
                    </form>
                  </div>

                  {(application.status === "pending" ||
                    application.status === "in_review") && (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleWithdraw}
                      >
                        {t("withdrawButton")}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="int-name">{t("fieldName")}</Label>
                      <Input
                        id="int-name"
                        required
                        value={applicantName}
                        onChange={(e) => setApplicantName(e.target.value)}
                        placeholder="Priya Deshmukh"
                      />
                    </div>
                    <div>
                      <Label htmlFor="int-inst">{t("fieldInstitution")}</Label>
                      <Input
                        id="int-inst"
                        required
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="University of Pune / Fergusson College"
                      />
                    </div>
                    <div>
                      <Label htmlFor="int-degree">{t("fieldDegree")}</Label>
                      <Input
                        id="int-degree"
                        required
                        value={degreeProgram}
                        onChange={(e) => setDegreeProgram(e.target.value)}
                        placeholder="M.A. Applied Psychology"
                      />
                    </div>
                    <div>
                      <Label htmlFor="int-year">{t("fieldYear")}</Label>
                      <Input
                        id="int-year"
                        required
                        value={yearOfStudy}
                        onChange={(e) => setYearOfStudy(e.target.value)}
                        placeholder="1st Year / Final Year"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="int-statement">{t("fieldStatement")}</Label>
                    <Textarea
                      id="int-statement"
                      required
                      minLength={10}
                      rows={4}
                      value={statementSummary}
                      onChange={(e) => setStatementSummary(e.target.value)}
                      placeholder={t("statementPlaceholder")}
                    />
                  </div>
                  <Button type="submit" disabled={submitting}>
                    <FileUp className="mr-1.5 h-4 w-4" />
                    {submitting ? t("submitting") : t("submitButton")}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="h-4 w-4 text-[#135e50]" />
                {t("notificationsTitle")}
              </CardTitle>
              <CardDescription>{t("notificationsDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <EmptyState
                  title={t("noNotificationsTitle")}
                  description={t("noNotificationsDesc")}
                />
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#090d12]">
                          {n.title}
                        </span>
                        {!n.readAt && <Badge variant="warning">New</Badge>}
                      </div>
                      <p className="mt-1 text-[#253342]">{n.body}</p>
                      {!n.readAt && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 h-7 px-2 text-xs"
                          onClick={() => handleMarkRead(n.id)}
                        >
                          {t("markRead")}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">{t("mentorshipTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-[#253342]">
              <Badge variant={flags.mentorship ? "success" : "warning"}>
                mentorship: {flags.mentorship ? "ON" : "OFF (Safe Launch)"}
              </Badge>
              <p>
                {flags.mentorship
                  ? t("mentorshipOnBody")
                  : t("mentorshipOffBody")}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
