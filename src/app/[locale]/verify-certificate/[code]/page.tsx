import { setRequestLocale } from "next-intl/server";
import { VerifyCertificateView } from "@/components/internship/verify-certificate-view";

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ locale: string; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  return <VerifyCertificateView code={decodeURIComponent(code)} />;
}
