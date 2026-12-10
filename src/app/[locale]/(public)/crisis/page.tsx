import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, ArrowLeft, HeartHandshake } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCrisisConfig } from "@/modules/ai/safety";

export default async function CrisisPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("public.crisisPage");
  const tStub = await getTranslations("portalStub");
  const config = getCrisisConfig();

  return (
    <main id="main-content" className="min-h-screen bg-[#faf8f5]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm font-medium text-[#1c3847] hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {tStub("backHome")}
          </Link>
          <LocaleSwitcher />
        </div>

        <Badge variant="default">
          <HeartHandshake className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {t("badge")}
        </Badge>
        <h1 className="mt-4 text-3xl font-light tracking-tight text-[#16232b] sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-base text-[#4d5e68]">{t("subtitle")}</p>
        <p className="mt-2 text-sm font-medium text-[#1c3847]">
          {t("disclaimer")}
        </p>

        <Card className="mt-6 border-[#b85d43]/40 bg-[#fdf5f2]">
          <CardContent className="flex items-start gap-3 pt-6 text-sm text-[#6b2f1f]">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#b85d43]"
              aria-hidden="true"
            />
            <p>{t("verifyWarning")}</p>
          </CardContent>
        </Card>

        <div className="mt-8 grid gap-4">
          {config.resources.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle>{item.name}</CardTitle>
                <Badge variant="success">{item.status}</Badge>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm text-[#4d5e68] sm:grid-cols-3">
                <div>
                  <span className="font-medium text-[#16232b]">
                    {t("phoneLabel")}:{" "}
                  </span>
                  <span className="font-mono text-xs">{item.phone}</span>
                </div>
                <div>
                  <span className="font-medium text-[#16232b]">
                    {t("hoursLabel")}:{" "}
                  </span>
                  <span>{item.hours}</span>
                </div>
                <div>
                  <span className="font-medium text-[#16232b]">
                    {t("languagesLabel")}:{" "}
                  </span>
                  <span>{item.languages.join(", ")}</span>
                </div>
                {item.url.startsWith("https://") && (
                  <div className="sm:col-span-3">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#135e50] underline underline-offset-4 hover:text-[#0f4c41]"
                    >
                      {item.url}
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
