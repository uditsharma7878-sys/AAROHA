"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { KineticPhoto, Reveal } from "@/components/motion";
import { MagneticWrapper } from "./magnetic-button";

const STAT_KEYS = ["age", "languages", "free"] as const;

export function WhoWeAreSection() {
  const t = useTranslations("public.whoWeAre");

  return (
    <section id="who-we-are" className="bg-white py-20 sm:py-26">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <Reveal className="lg:col-span-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#090d12]/20 bg-[#f4f7fb] px-3.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#090d12] uppercase">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#135e50]"
            />
            {t("eyebrow")}
          </p>

          <h2 className="mt-5 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            {t("heading")}
          </h2>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#253342]">
            {t("body")}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <MagneticWrapper>
              <Link
                href="/app"
                data-cursor="button"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#090d12] py-2 pr-2 pl-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1a2430] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <span>{t("ctaPrimary")}</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#f5cd47] text-[#090d12]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </MagneticWrapper>

            <Link
              href="/trust"
              className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-[#090d12] bg-white px-5 text-sm font-semibold text-[#090d12] transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
            >
              <span>{t("ctaSecondary")}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-[#090d12]/15 pt-7">
            {STAT_KEYS.map((key) => (
              <div key={key}>
                <dt className="text-3xl font-bold tracking-tight text-[#090d12] sm:text-4xl">
                  {t(`stats.${key}.value`)}
                </dt>
                <dd className="mt-1 text-xs leading-snug font-medium text-[#253342] sm:text-sm">
                  {t(`stats.${key}.label`)}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#090d12]/15 bg-[#f4f7fb] p-3 shadow-sm">
            <KineticPhoto
              src="/images/indian-session-support.webp"
              alt={t("photoAlt")}
              sizes="(max-width: 1024px) 100vw, 48vw"
              mode="parallax"
              aspectClassName="aspect-[5/4] rounded-2xl"
            />
            <div className="mt-3 flex items-center justify-between gap-3 px-2 py-1 text-xs text-[#253342]">
              <span className="font-semibold text-[#090d12]">
                {t("photoTitle")}
              </span>
              <span className="rounded-full bg-[#090d12] px-2.5 py-0.5 text-[11px] font-medium text-[#f5cd47]">
                {t("photoBadge")}
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
