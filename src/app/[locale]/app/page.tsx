import { setRequestLocale } from "next-intl/server";
import { DashboardView } from "@/components/wellness/dashboard-view";

export default async function WellnessDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DashboardView />;
}
