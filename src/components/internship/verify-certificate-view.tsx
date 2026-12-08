"use client";

import * as React from "react";
import { Award, CheckCircle2, ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface VerifiedCertificatePayload {
  certificateCode: string;
  recipientName: string;
  programTitle: string;
  batchCode: string | null;
  issuedAt: string;
  revokedAt: string | null;
  nonAccreditationNotice: string;
}

export function VerifyCertificateView({ code }: { code: string }) {
  const [loading, setLoading] = React.useState(true);
  const [verified, setVerified] = React.useState(false);
  const [cert, setCert] = React.useState<VerifiedCertificatePayload | null>(
    null
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    async function run() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/certificates/${encodeURIComponent(code)}`
        );
        const json = await res.json();
        if (!active) return;
        if (res.ok && json.certificate) {
          setVerified(Boolean(json.verified));
          setCert(json.certificate);
          setErrorMessage(null);
        } else {
          setVerified(false);
          setCert(null);
          setErrorMessage(
            json.message ?? "Certificate verification record not found."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    run();
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-12 text-[#090d12]">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-sm font-semibold text-[#135e50] underline"
          >
            AAROH Home
          </Link>
          <Badge variant="neutral">Public Certificate Verification</Badge>
        </div>

        <Card className="border-stone-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Award className="h-5 w-5 text-[#135e50]" />
              Verification Code: {code}
            </CardTitle>
            <CardDescription>
              Non-clinical educational completion lookup
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {loading ? (
              <p className="text-sm text-[#4d5e68]">
                Verifying certificate record...
              </p>
            ) : cert ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {verified ? (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      Valid Educational Record
                    </Badge>
                  ) : (
                    <Badge variant="warning">
                      <ShieldAlert className="mr-1 h-3.5 w-3.5" />
                      Revoked
                    </Badge>
                  )}
                </div>

                <div className="space-y-1 text-sm text-[#253342]">
                  <div>
                    Recipient: <strong>{cert.recipientName}</strong>
                  </div>
                  <div>
                    Program: <strong>{cert.programTitle}</strong>
                  </div>
                  {cert.batchCode && <div>Batch: {cert.batchCode}</div>}
                  <div>
                    Issued: {new Date(cert.issuedAt).toLocaleDateString()}
                  </div>
                </div>

                <Alert variant="warning">
                  <AlertTitle>Non-Accreditation Disclosure</AlertTitle>
                  <AlertDescription>
                    {cert.nonAccreditationNotice}
                  </AlertDescription>
                </Alert>
              </div>
            ) : (
              <Alert variant="warning">
                <AlertTitle>Record Not Found</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
