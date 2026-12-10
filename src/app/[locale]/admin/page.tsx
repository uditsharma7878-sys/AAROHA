import { setRequestLocale } from "next-intl/server";
import { MetricsOverview } from "@/components/admin/metrics-overview";

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MetricsOverview />;
}
