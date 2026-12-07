import { getTranslations, setRequestLocale } from "next-intl/server";
import { PortalStub } from "@/components/portal-stub";
import { WELLNESS_MODULE } from "@/modules/wellness";

export default async function WellnessPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("portals");

  return (
    <PortalStub
      title={t("wellnessTitle")}
      description={t("wellnessDesc")}
      routePath={WELLNESS_MODULE.basePath}
      requiredPermission={WELLNESS_MODULE.requiredPermission}
      plannedFeatures={WELLNESS_MODULE.features}
      gatedFlags={["appointments", "payments"]}
    />
  );
}
