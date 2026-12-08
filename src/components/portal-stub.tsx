import { getTranslations } from "next-intl/server";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getEnv } from "@/lib/env";
import { getFeatureFlags, type FeatureFlagKey } from "@/modules/feature-flags";
import type { PermissionKey } from "@/modules/rbac";

interface PortalStubProps {
  title: string;
  description: string;
  routePath: string;
  requiredPermission: PermissionKey;
  plannedFeatures: readonly string[];
  gatedFlags?: readonly FeatureFlagKey[];
}

export async function PortalStub({
  title,
  description,
  routePath,
  requiredPermission,
  plannedFeatures,
  gatedFlags = [],
}: PortalStubProps) {
  const t = await getTranslations("portalStub");
  const tBrand = await getTranslations("brand");
  const flags = getFeatureFlags(getEnv());

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("backHome")}
            </Link>
            <span className="text-sm font-semibold text-teal-900">
              {tBrand("name")}
            </span>
          </div>
          <LocaleSwitcher />
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge>{routePath}</Badge>
          <Badge variant="neutral">
            <ShieldCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            {requiredPermission}
          </Badge>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-stone-700">{description}</p>

        <Card className="mt-6 border-teal-200/80 bg-teal-50/50">
          <CardContent className="pt-6 text-sm text-teal-950">
            {t("scaffoldNotice")}
          </CardContent>
        </Card>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Module Capabilities</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-stone-700">
                {plannedFeatures.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-teal-700"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {gatedFlags.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Feature Flag Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {gatedFlags.map((flagKey) => (
                  <div
                    key={flagKey}
                    className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                  >
                    <span className="font-mono text-xs text-stone-800">
                      {flagKey}
                    </span>
                    <Badge variant={flags[flagKey] ? "default" : "warning"}>
                      {flags[flagKey] ? "enabled" : t("flagDisabled")}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
