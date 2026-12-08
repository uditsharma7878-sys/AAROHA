import { setRequestLocale } from "next-intl/server";
import { ProfessionalProfileView } from "@/components/professional/profile-view";

export default async function ProfessionalProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfessionalProfileView />;
}
