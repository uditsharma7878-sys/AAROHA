import { getTranslations, setRequestLocale } from "next-intl/server";
import { PortalStub } from "@/components/portal-stub";
import { ADMIN_MODULE } from "@/modules/admin";

export default async function AdminPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("portals");

  return (
    <PortalStub
      title={t("adminTitle")}
      description={t("adminDesc")}
      routePath={ADMIN_MODULE.basePath}
      requiredPermission={ADMIN_MODULE.requiredPermission}
      plannedFeatures={ADMIN_MODULE.features}
      gatedFlags={["appointments", "mentorship", "certificates", "payments"]}
    />
  );
}
