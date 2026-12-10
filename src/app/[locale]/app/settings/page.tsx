import { setRequestLocale } from "next-intl/server";
import { PrivacySettingsView } from "@/components/wellness/settings-view";

export default async function WellnessSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PrivacySettingsView />;
}
