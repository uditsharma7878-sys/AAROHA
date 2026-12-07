import { getTranslations, setRequestLocale } from "next-intl/server";
import { PortalStub } from "@/components/portal-stub";
import { INTERNSHIP_MODULE } from "@/modules/internship";

export default async function InternshipPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("portals");

  return (
    <PortalStub
      title={t("internshipTitle")}
      description={t("internshipDesc")}
      routePath={INTERNSHIP_MODULE.basePath}
      requiredPermission={INTERNSHIP_MODULE.requiredPermission}
      plannedFeatures={INTERNSHIP_MODULE.features}
      gatedFlags={["mentorship", "certificates"]}
    />
  );
}
