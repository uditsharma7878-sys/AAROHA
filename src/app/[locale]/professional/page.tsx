import { setRequestLocale } from "next-intl/server";
import { ProfessionalApplicationView } from "@/components/professional/application-view";

export default async function ProfessionalPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProfessionalApplicationView />;
}
