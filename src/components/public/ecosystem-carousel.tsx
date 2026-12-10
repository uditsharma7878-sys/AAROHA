"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useReducedMotionPref } from "@/lib/motion-prefs";

const ECOSYSTEM_CARDS = [
  { key: "wellness", href: "/app", badge: "/app" },
  { key: "internship", href: "/internship", badge: "/internship" },
  { key: "professional", href: "/professional", badge: "/professional" },
  { key: "admin", href: "/admin", badge: "/admin" },
  { key: "crisis", href: "/crisis", badge: "/crisis" },
] as const;

export function EcosystemCarousel() {
  const t = useTranslations("public.ecosystem");
  const reducedMotion = useReducedMotionPref();
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: true,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi || !autoPlay || reducedMotion) return;
    const timer = window.setInterval(() => {
      emblaApi.scrollNext();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [emblaApi, autoPlay, reducedMotion]);

  return (
    <section
      className="bg-[#f4f7fb] py-20 sm:py-24"
      aria-roledescription="carousel"
      aria-label={t("heading")}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#135e50] uppercase">
              {t("eyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl">
              {t("heading")}
            </h2>
            <p className="mt-2 text-base text-[#253342]">{t("subheading")}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label={t("prev")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#090d12]/30 bg-white text-[#090d12] transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              aria-label={autoPlay ? t("pause") : t("play")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#090d12]/30 bg-white text-[#090d12] transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
            >
              {autoPlay ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label={t("next")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#090d12]/30 bg-white text-[#090d12] transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={emblaRef}
          data-cursor="slider"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") emblaApi?.scrollPrev();
            if (e.key === "ArrowRight") emblaApi?.scrollNext();
          }}
          className="mt-10 overflow-hidden rounded-2xl focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
        >
          <div className="flex gap-5">
            {ECOSYSTEM_CARDS.map((card) => (
              <div
                key={card.key}
                className="min-w-0 flex-[0_0_88%] sm:flex-[0_0_52%] lg:flex-[0_0_38%]"
              >
                <article className="flex h-full flex-col justify-between rounded-3xl border border-[#090d12]/15 bg-white p-7 shadow-xs transition-colors hover:border-[#090d12]/45">
                  <div>
                    <span className="inline-flex rounded-full bg-[#090d12] px-3 py-1 font-mono text-xs font-semibold text-[#f5cd47]">
                      {card.badge}
                    </span>
                    <h3 className="mt-4 text-xl font-semibold text-[#090d12]">
                      {t(`cards.${card.key}.title`)}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#253342]">
                      {t(`cards.${card.key}.body`)}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-[#090d12]/10 pt-4">
                    <Link
                      href={card.href}
                      className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-[#090d12] hover:text-[#135e50] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
                    >
                      <span>{t("openRoute")}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1">
          {ECOSYSTEM_CARDS.map((card, idx) => (
            <button
              key={card.key}
              type="button"
              onClick={() => emblaApi?.scrollTo(idx)}
              aria-label={`${t("slide")} ${idx + 1}`}
              aria-current={idx === selectedIndex ? "true" : undefined}
              className="inline-flex h-7 min-w-7 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className={`block h-2 rounded-full transition-all ${
                  idx === selectedIndex
                    ? "w-6 bg-[#1c3847]"
                    : "w-2 bg-stone-300 hover:bg-stone-400"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
