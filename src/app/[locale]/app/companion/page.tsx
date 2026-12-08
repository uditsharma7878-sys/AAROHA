import { setRequestLocale } from "next-intl/server";
import { CompanionView } from "@/components/wellness/companion-view";

export default async function WellnessCompanionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CompanionView />;
}
