import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function TrustAndSafetyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("public.trustPage");
  const tStub = await getTranslations("portalStub");

  const items = [
    { key: "isolation", Icon: Lock },
    { key: "ai", Icon: Sparkles },
    { key: "age", Icon: UserCheck },
    { key: "honesty", Icon: ShieldCheck },
  ] as const;

  return (
    <main id="main-content" className="min-h-screen bg-[#faf8f5]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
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

        <Badge>{t("badge")}</Badge>
        <h1 className="mt-4 text-3xl font-light tracking-tight text-[#16232b] sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#4d5e68]">
          {t("subtitle")}
        </p>

        <Alert variant="warning" className="mt-6">
          <AlertTitle>{t("legalNoticeTitle")}</AlertTitle>
          <AlertDescription>{t("legalNoticeBody")}</AlertDescription>
        </Alert>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {items.map(({ key, Icon }) => (
            <Card key={key} className="border-stone-200/90 bg-white">
              <CardHeader>
                <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8eff3] text-[#1c3847]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>{t(`cards.${key}.title`)}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-[#4d5e68]">
                {t(`cards.${key}.body`)}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
