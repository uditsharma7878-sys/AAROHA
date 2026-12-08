import { setRequestLocale } from "next-intl/server";
import { AssessmentsView } from "@/components/wellness/assessments-view";

export default async function WellnessAssessmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AssessmentsView />;
}
