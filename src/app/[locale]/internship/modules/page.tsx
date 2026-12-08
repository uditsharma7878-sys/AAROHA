import { setRequestLocale } from "next-intl/server";
import { ModulesView } from "@/components/internship/modules-view";

export default async function InternshipModulesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ModulesView />;
}
