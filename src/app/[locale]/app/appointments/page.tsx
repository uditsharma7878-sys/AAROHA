import { setRequestLocale } from "next-intl/server";
import { WellnessAppointmentsView } from "@/components/wellness/appointments-view";

export default async function WellnessAppointmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <WellnessAppointmentsView />;
}
