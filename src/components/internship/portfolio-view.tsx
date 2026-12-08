"use client";

import * as React from "react";
import { Award, CheckCircle2, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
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
import type {
  AssignmentSubmissionRecord,
  CertificateEligibilityResult,
  InternshipCertificateRecord,
} from "@/modules/internship/types";

interface PortfolioPayload {
  displayName: string;
  roles: string[];
  application: {
    status: string;
    institution: string;
    degreeProgram: string;
    yearOfStudy: string;
    batchCode: string | null;
    mentorLabel: string | null;
  } | null;
  eligibility: CertificateEligibilityResult;
  communityPostsCount: number;
  ethicalBestPracticeSimulations: number;
  assignments: AssignmentSubmissionRecord[];
  certificate: InternshipCertificateRecord | null;
  flags: { mentorship: boolean; certificates: boolean };
}

export function PortfolioView() {
  const t = useTranslations("internshipPortal.portfolio");
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [portfolio, setPortfolio] = React.useState<PortfolioPayload | null>(
    null
  );
  const [claiming, setClaiming] = React.useState(false);

  const loadPortfolio = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/internship/portfolio");
      const json = await res.json();
      if (res.ok) setPortfolio(json.portfolio);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleClaimCertificate = async () => {
    setClaiming(true);
    try {
      const res = await fetch("/api/internship/certificates", {
        method: "POST",
      });
      const json = await res.json();
      if (res.ok) {
        pushToast({ title: t("toastCertIssued"), tone: "success" });
        await loadPortfolio();
      } else {
        pushToast({
          title: json.message ?? "Certificate cannot be issued yet.",
          tone: "warning",
        });
      }
    } finally {
      setClaiming(false);
    }
  };

  if (loading || !portfolio) {
    return <p className="text-sm text-[#4d5e68]">{t("loading")}</p>;
  }

  const { eligibility, flags, certificate } = portfolio;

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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardDescription>{t("metricModules")}</CardDescription>
            <CardTitle className="text-2xl">
              {eligibility.completedModules}/{eligibility.totalModules}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardDescription>{t("metricQuizzes")}</CardDescription>
            <CardTitle className="text-2xl">
              {eligibility.passedQuizzes}/{eligibility.totalModules}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardDescription>{t("metricSimulations")}</CardDescription>
            <CardTitle className="text-2xl">
              {eligibility.completedSimulations}/{eligibility.totalSimulations}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardDescription>{t("metricCommunity")}</CardDescription>
            <CardTitle className="text-2xl">
              {portfolio.communityPostsCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="h-5 w-5 text-[#135e50]" />
              {t("certCardTitle")}
            </CardTitle>
            <Badge variant={flags.certificates ? "success" : "warning"}>
              certificates: {flags.certificates ? "ON" : "OFF (Safe Launch)"}
            </Badge>
          </div>
          <CardDescription>{t("certCardDesc")}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!flags.certificates ? (
            <Alert variant="warning">
              <AlertTitle>{t("certFlagOffTitle")}</AlertTitle>
              <AlertDescription>{t("certFlagOffBody")}</AlertDescription>
            </Alert>
          ) : certificate ? (
            <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-[#090d12]">
                  <CheckCircle2 className="h-5 w-5 text-[#135e50]" />
                  {certificate.programTitle}
                </div>
                <Badge variant="success">{certificate.certificateCode}</Badge>
              </div>
              <div className="text-sm text-[#253342]">
                Recipient: <strong>{certificate.recipientName}</strong>
                {certificate.batchCode ? ` · Batch ${certificate.batchCode}` : ""}
              </div>
              <p className="text-xs text-[#4d5e68]">
                {certificate.nonAccreditationNotice}
              </p>
              <Link
                href={`/verify-certificate/${certificate.certificateCode}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#135e50] underline"
              >
                {t("openVerificationLink")}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {eligibility.missingItems.length > 0 && (
                <Alert variant="info">
                  <AlertTitle>{t("missingTitle")}</AlertTitle>
                  <AlertDescription>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                      {eligibility.missingItems.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
              <Button
                disabled={!eligibility.eligible || claiming}
                onClick={handleClaimCertificate}
              >
                <Award className="mr-1.5 h-4 w-4" />
                {claiming ? t("issuing") : t("claimButton")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
