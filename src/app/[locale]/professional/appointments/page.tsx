import { setRequestLocale } from "next-intl/server";
import { ProfessionalAppointmentsView } from "@/components/professional/appointments-view";

export default async function ProfessionalAppointmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfessionalAppointmentsView />;
}
