import { getTranslations, setRequestLocale } from "next-intl/server";
import { PortalStub } from "@/components/portal-stub";
import { PROFESSIONAL_MODULE } from "@/modules/professional";

export default async function ProfessionalPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("portals");

  return (
    <PortalStub
      title={t("professionalTitle")}
      description={t("professionalDesc")}
      routePath={PROFESSIONAL_MODULE.basePath}
      requiredPermission={PROFESSIONAL_MODULE.requiredPermission}
      plannedFeatures={PROFESSIONAL_MODULE.features}
      gatedFlags={["appointments"]}
    />
  );
}
