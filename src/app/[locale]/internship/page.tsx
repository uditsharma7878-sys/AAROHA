import { setRequestLocale } from "next-intl/server";
import { OverviewApplicationView } from "@/components/internship/overview-application-view";

export default async function InternshipOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OverviewApplicationView />;
}
