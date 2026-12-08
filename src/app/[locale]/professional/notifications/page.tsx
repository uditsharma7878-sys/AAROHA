import { setRequestLocale } from "next-intl/server";
import { ProfessionalNotificationsMentorshipView } from "@/components/professional/notifications-mentorship-view";

export default async function ProfessionalNotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfessionalNotificationsMentorshipView />;
}
