import { getTranslations, setRequestLocale } from "next-intl/server";
import { Shield, HeartHandshake, Lock, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getEnv } from "@/lib/env";
import { getFeatureFlags } from "@/modules/feature-flags";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations();
  const flags = getFeatureFlags(getEnv());

  const portals = [
    {
      href: "/app",
      title: t("portals.wellnessTitle"),
      description: t("portals.wellnessDesc"),
      tag: "adult_user",
    },
    {
      href: "/internship",
      title: t("portals.internshipTitle"),
      description: t("portals.internshipDesc"),
      tag: "psychology_student",
    },
    {
      href: "/professional",
      title: t("portals.professionalTitle"),
      description: t("portals.professionalDesc"),
      tag: "verified_psychologist",
    },
    {
      href: "/admin",
      title: t("portals.adminTitle"),
      description: t("portals.adminDesc"),
      tag: "admin · isolated",
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[#faf8f5] text-stone-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-teal-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-800 text-sm font-semibold text-white">
              A
            </span>
            <div>
              <p className="text-base font-semibold tracking-tight text-stone-900">
                {t("brand.name")}
              </p>
              <p className="text-xs text-stone-600">{t("brand.tagline")}</p>
            </div>
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-3"
          >
            <Link
              href="/app"
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
            >
              {t("nav.wellness")}
            </Link>
            <Link
              href="/internship"
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
            >
              {t("nav.internship")}
            </Link>
            <Link
              href="/professional"
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
            >
              {t("nav.professional")}
            </Link>
            <Link
              href="/admin"
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
            >
              {t("nav.admin")}
            </Link>
            <LocaleSwitcher />
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <section className="rounded-3xl border border-stone-200/90 bg-gradient-to-br from-white via-[#f7fbf9] to-[#f3ede2] p-8 shadow-xs sm:p-12">
          <Badge>{t("brand.phaseBadge")}</Badge>
          <h1 className="mt-5 max-w-3xl text-3xl font-semibold tracking-tight text-stone-900 sm:text-5xl sm:leading-tight">
            {t("hero.title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-700 sm:text-lg">
            {t("hero.subtitle")}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/app"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-teal-800 px-6 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-900 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {t("hero.ctaPrimary")}
            </Link>
            <a
              href="#architecture-notices"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {t("hero.ctaSecondary")}
            </a>
          </div>
        </section>

        <section
          id="architecture-notices"
          aria-label="Platform safeguards"
          className="mt-10 grid gap-5 md:grid-cols-3"
        >
          <Card>
            <CardHeader>
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
                <Shield className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{t("notices.ageTitle")}</CardTitle>
              <CardDescription>{t("notices.ageBody")}</CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{t("notices.honestyTitle")}</CardTitle>
              <CardDescription>{t("notices.honestyBody")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {Object.entries(flags).map(([key, enabled]) => (
                <Badge key={key} variant={enabled ? "default" : "neutral"}>
                  {key}: {enabled ? "on" : "off"}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-800">
                <HeartHandshake className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{t("notices.crisisTitle")}</CardTitle>
              <CardDescription>{t("notices.crisisBody")}</CardDescription>
            </CardHeader>
          </Card>
        </section>

        <section className="mt-12">
          <div className="mb-6 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-teal-800" aria-hidden="true" />
            <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
              {t("portals.heading")}
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {portals.map((portal) => (
              <Link
                key={portal.href}
                href={portal.href}
                className="group block rounded-2xl focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none"
              >
                <Card className="h-full transition-colors group-hover:border-teal-300 group-hover:bg-white">
                  <CardHeader>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <CardTitle>{portal.title}</CardTitle>
                      <Badge variant="neutral">{portal.tag}</Badge>
                    </div>
                    <CardDescription>{portal.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200/80 bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-stone-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{t("footer.copyright")}</p>
          <p>{t("footer.disclaimer")}</p>
        </div>
      </footer>
    </div>
  );
}
