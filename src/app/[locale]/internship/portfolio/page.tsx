import { setRequestLocale } from "next-intl/server";
import { PortfolioView } from "@/components/internship/portfolio-view";

export default async function InternshipPortfolioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PortfolioView />;
}
