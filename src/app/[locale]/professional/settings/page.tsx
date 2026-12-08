import { setRequestLocale } from "next-intl/server";
import { ProfessionalSettingsView } from "@/components/professional/settings-view";

export default async function ProfessionalSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfessionalSettingsView />;
}
