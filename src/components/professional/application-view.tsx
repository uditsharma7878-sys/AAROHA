"use client";

import * as React from "react";
import { CheckCircle2, FileUp, ShieldAlert, ShieldCheck, Upload } from "lucide-react";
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
import { useToast } from "@/components/ui/toast";
import {
  PRACTICE_AREA_OPTIONS,
  SUPPORTED_PRACTICE_LANGUAGES,
} from "@/modules/professional/validators";
import type { ProfessionalApplicationRecord } from "@/modules/professional/types";

export function ProfessionalApplicationView() {
  const t = useTranslations("professionalPortal.application");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [application, setApplication] =
    React.useState<ProfessionalApplicationRecord | null>(null);

  const [fullName, setFullName] = React.useState("");
  const [registrationCouncil, setRegistrationCouncil] = React.useState("");
  const [licenseReference, setLicenseReference] = React.useState("");
  const [specialization, setSpecialization] = React.useState("");
  const [yearsExperience, setYearsExperience] = React.useState("3");
  const [languages, setLanguages] = React.useState<string[]>(["en", "hi"]);
  const [practiceAreas, setPracticeAreas] = React.useState<string[]>([
    PRACTICE_AREA_OPTIONS[0],
  ]);
  const [bioSummary, setBioSummary] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const [credFile, setCredFile] = React.useState<File | null>(null);
  const [idFile, setIdFile] = React.useState<File | null>(null);
  const [uploadingKind, setUploadingKind] = React.useState<string | null>(null);

  const loadState = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/professional/application");
      const json = await res.json();
      if (res.ok) setApplication(json.application ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadState();
  }, [loadState]);

  const toggleItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setter(
      list.includes(value) ? list.filter((i) => i !== value) : [...list, value]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/professional/application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          registrationCouncil,
          licenseReference,
          specialization,
          yearsExperience: Number(yearsExperience) || 0,
          languages: languages.length > 0 ? languages : ["en"],
          practiceAreas:
            practiceAreas.length > 0 ? practiceAreas : [PRACTICE_AREA_OPTIONS[0]],
          bioSummary,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastSubmitted"), tone: "success" });
        await loadState();
      } else {
        pushToast({
          title: json.message ?? "Could not submit professional application.",
          tone: "warning",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async (
    docKind: "credential" | "identity",
    file: File | null
  ) => {
    if (!file || !application) return;
    setUploadingKind(docKind);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("docKind", docKind);
      fd.append("applicationId", application.id);
      const res = await fetch("/api/professional/documents", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastDocUploaded"), tone: "success" });
        if (docKind === "credential") setCredFile(null);
        else setIdFile(null);
        await loadState();
      } else {
        pushToast({
          title: json.message ?? "Document upload failed.",
          tone: "warning",
        });
      }
    } finally {
      setUploadingKind(null);
    }
  };

  const handleViewDoc = async (docPath: string) => {
    const res = await fetch(
      `/api/professional/documents?path=${encodeURIComponent(docPath)}`
    );
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.signedUrl) {
      window.open(json.signedUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">{t("badge")}</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#253342]">{t("subtitle")}</p>
      </div>

      <Alert variant="info">
        <AlertTitle>{t("honestyTitle")}</AlertTitle>
        <AlertDescription>{t("honestyBody")}</AlertDescription>
      </Alert>

      {loading ? (
        <p className="text-sm text-[#4d5e68]">{t("loading")}</p>
      ) : application ? (
        <div className="space-y-6">
          {application.status !== "approved" && (
            <Alert variant="warning">
              <AlertTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" />
                {t("notApprovedBannerTitle")} ({application.status})
              </AlertTitle>
              <AlertDescription>{t("notApprovedBannerBody")}</AlertDescription>
            </Alert>
          )}

          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">
                    {application.fullName}
                  </CardTitle>
                  <CardDescription>
                    {application.registrationCouncil} ·{" "}
                    {application.licenseReference} · {application.specialization}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    application.status === "approved"
                      ? "success"
                      : application.status === "rejected" ||
                          application.status === "suspended"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {application.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm text-[#253342]">{application.bioSummary}</p>

              {application.reviewNote && (
                <Alert variant="info">
                  <AlertTitle>{t("reviewNoteTitle")}</AlertTitle>
                  <AlertDescription>{application.reviewNote}</AlertDescription>
                </Alert>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {/* Credential Document */}
                <div className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#090d12]">
                      <ShieldCheck className="h-4 w-4 text-[#135e50]" />
                      {t("credentialDocTitle")}
                    </div>
                    {application.credentialDocumentPath && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleViewDoc(application.credentialDocumentPath!)
                        }
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-[#135e50]" />
                        {t("viewDoc")}
                      </Button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#4d5e68]">
                    {t("docHint")}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      id="pro-cred-doc"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                      onChange={(e) =>
                        setCredFile(e.target.files?.[0] ?? null)
                      }
                      className="text-xs"
                    />
                    <Button
                      size="sm"
                      disabled={!credFile || uploadingKind === "credential"}
                      onClick={() => handleUpload("credential", credFile)}
                    >
                      <Upload className="mr-1 h-3.5 w-3.5" />
                      {t("uploadCredentialButton")}
                    </Button>
                  </div>
                </div>

                {/* Identity Document */}
                <div className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#090d12]">
                      <ShieldCheck className="h-4 w-4 text-[#135e50]" />
                      {t("identityDocTitle")}
                    </div>
                    {application.identityDocumentPath && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleViewDoc(application.identityDocumentPath!)
                        }
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-[#135e50]" />
                        {t("viewDoc")}
                      </Button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#4d5e68]">
                    {t("docHint")}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      id="pro-id-doc"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                      onChange={(e) => setIdFile(e.target.files?.[0] ?? null)}
                      className="text-xs"
                    />
                    <Button
                      size="sm"
                      disabled={!idFile || uploadingKind === "identity"}
                      onClick={() => handleUpload("identity", idFile)}
                    >
                      <Upload className="mr-1 h-3.5 w-3.5" />
                      {t("uploadIdentityButton")}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">{t("formTitle")}</CardTitle>
            <CardDescription>{t("formDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="pro-name">{t("fieldName")}</Label>
                  <Input
                    id="pro-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Ananya Kulkarni"
                  />
                </div>
                <div>
                  <Label htmlFor="pro-council">{t("fieldCouncil")}</Label>
                  <Input
                    id="pro-council"
                    required
                    value={registrationCouncil}
                    onChange={(e) => setRegistrationCouncil(e.target.value)}
                    placeholder="Rehabilitation Council of India (RCI)"
                  />
                </div>
                <div>
                  <Label htmlFor="pro-license">{t("fieldLicense")}</Label>
                  <Input
                    id="pro-license"
                    required
                    value={licenseReference}
                    onChange={(e) => setLicenseReference(e.target.value)}
                    placeholder="CRR-A12345"
                  />
                </div>
                <div>
                  <Label htmlFor="pro-spec">{t("fieldSpec")}</Label>
                  <Input
                    id="pro-spec"
                    required
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="Clinical & Counseling Psychology"
                  />
                </div>
                <div>
                  <Label htmlFor="pro-exp">{t("fieldExp")}</Label>
                  <Input
                    id="pro-exp"
                    type="number"
                    min={0}
                    max={70}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                  />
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
                      onClick={() => toggleItem(languages, setLanguages, lang)}
                    >
                      {lang.toUpperCase()}
                    </Button>
                  ))}
                </div>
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
                        toggleItem(practiceAreas, setPracticeAreas, area)
                      }
                    >
                      {area}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="pro-bio">{t("fieldBio")}</Label>
                <Textarea
                  id="pro-bio"
                  required
                  minLength={10}
                  rows={4}
                  value={bioSummary}
                  onChange={(e) => setBioSummary(e.target.value)}
                  placeholder={t("bioPlaceholder")}
                />
              </div>

              <Button type="submit" disabled={submitting}>
                <FileUp className="mr-1.5 h-4 w-4" />
                {submitting ? t("submitting") : t("submitButton")}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
