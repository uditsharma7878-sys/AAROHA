import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default async function PrivacyPlaceholderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("public.legalPage");
  const tStub = await getTranslations("portalStub");

  return (
    <main id="main-content" className="min-h-screen bg-[#faf8f5]">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm font-medium text-[#1c3847] hover:bg-stone-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {tStub("backHome")}
          </Link>
          <LocaleSwitcher />
        </div>

        <Badge variant="warning">{t("badge")}</Badge>
        <h1 className="mt-4 text-3xl font-light tracking-tight text-[#16232b]">
          {t("privacyTitle")}
        </h1>
        <Card className="mt-6">
          <CardContent className="pt-6 text-base leading-relaxed text-[#4d5e68]">
            {t("privacyBody")}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
