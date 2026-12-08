"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { KineticPhoto, Reveal } from "@/components/motion";

const PATHWAY_CARDS = [
  {
    key: "reflection",
    href: "/app",
    image: "/images/indian-woman-joy.webp",
    live: true,
  },
  {
    key: "grounding",
    href: "/app",
    image: "/images/indian-chai-hands.webp",
    live: true,
  },
  {
    key: "internship",
    href: "/internship",
    image: "/images/indian-student-campus.webp",
    live: true,
  },
  {
    key: "specialists",
    href: "/professional",
    image: "/images/indian-session-support.webp",
    live: false,
  },
] as const;

export function CarePathwaysSection() {
  const t = useTranslations("public.pathways");

  return (
    <section className="bg-[#f4f7fb] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#135e50] uppercase">
              {t("eyebrow")}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl">
              {t("heading")}
            </h2>
            <p className="mt-2 text-sm text-[#253342] sm:text-base">
              {t("subheading")}
            </p>
          </div>

          <Link
            href="/trust"
            className="inline-flex items-center gap-2 rounded-full border-2 border-[#090d12] bg-white px-4 py-2 text-xs font-semibold text-[#090d12] transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
          >
            <span>{t("viewCharter")}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PATHWAY_CARDS.map((card, index) => (
            <Reveal key={card.key} delay={index * 0.05}>
              <Link
                href={card.href}
                className="group block overflow-hidden rounded-3xl border border-[#090d12]/15 bg-white p-2.5 shadow-xs transition-all hover:-translate-y-1 hover:border-[#090d12]/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
              >
                <div className="relative">
                  <KineticPhoto
                    src={card.image}
                    alt={t(`cards.${card.key}.alt`)}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    mode="hover-depth"
                    aspectClassName="aspect-[4/5] rounded-2xl"
                  />

                  <span
                    className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-semibold shadow-xs ${
                      card.live
                        ? "bg-[#090d12] text-[#f5cd47]"
                        : "bg-white text-[#090d12] ring-1 ring-[#090d12]/20"
                    }`}
                  >
                    {t(`cards.${card.key}.status`)}
                  </span>
                </div>

                <div className="px-2 pt-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#090d12] group-hover:text-[#135e50]">
                      {t(`cards.${card.key}.title`)}
                    </h3>
                    <ArrowUpRight
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#090d12] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#253342]">
                    {t(`cards.${card.key}.tags`)}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
