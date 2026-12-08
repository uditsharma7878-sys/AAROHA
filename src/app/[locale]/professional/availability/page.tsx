import { setRequestLocale } from "next-intl/server";
import { ProfessionalAvailabilityView } from "@/components/professional/availability-view";

export default async function ProfessionalAvailabilityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfessionalAvailabilityView />;
}
