"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  type MotionValue,
  useScroll,
  useTransform,
} from "motion/react";
import { useTranslations } from "next-intl";
import { useReducedMotionPref } from "@/lib/motion-prefs";

/**
 * ParallaxSanctuary — Rebuilt from Skiper UI `skiper30` (Oliver Parallax)
 * Multi-column scroll-linked parallax gallery using Motion (`useScroll`/`useTransform`)
 * with calm pacing, responsive column collapse, and reduced-motion fallback.
 * Attribution: Inspired by Skiper UI (https://skiper-ui.com) by @gurvinder-singh02.
 */

const GALLERY_COLUMNS = [
  [
    { src: "/images/indian-session-support.webp", key: "tile1" },
    { src: "/images/indian-circle-tea.webp", key: "tile2" },
  ],
  [
    { src: "/images/indian-elder-terrace.webp", key: "tile3" },
    { src: "/images/indian-student-campus.webp", key: "tile4" },
  ],
  [
    { src: "/images/indian-chai-hands.webp", key: "tile5" },
    { src: "/images/story-sanctuary.webp", key: "tile6" },
  ],
] as const;

function ParallaxColumn({
  items,
  y,
  reducedMotion,
  className = "",
}: {
  items: ReadonlyArray<{ src: string; key: string }>;
  y: MotionValue<number>;
  reducedMotion: boolean;
  className?: string;
}) {
  const t = useTranslations("public.parallax");

  return (
    <motion.div
      style={reducedMotion ? {} : { y }}
      className={`flex flex-col gap-4 sm:gap-6 ${className}`}
    >
      {items.map((item) => (
        <figure
          key={item.key}
          className="group overflow-hidden rounded-2xl border border-[#090d12]/15 bg-white shadow-xs"
        >
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <Image
              src={item.src}
              alt={t(`tiles.${item.key}.alt`)}
              fill
              sizes="(max-width: 768px) 50vw, 30vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </div>
          <figcaption className="px-4 py-3 text-xs font-semibold text-[#090d12]">
            {t(`tiles.${item.key}.caption`)}
          </figcaption>
        </figure>
      ))}
    </motion.div>
  );
}

export function ParallaxSanctuary() {
  const t = useTranslations("public.parallax");
  const reducedMotion = useReducedMotionPref();
  const galleryRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: galleryRef,
    offset: ["start end", "end start"],
  });

  const yCol1 = useTransform(scrollYProgress, [0, 1], [-30, 55]);
  const yCol2 = useTransform(scrollYProgress, [0, 1], [45, -65]);
  const yCol3 = useTransform(scrollYProgress, [0, 1], [-20, 45]);

  return (
    <section className="overflow-hidden bg-[#f4f7fb] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#135e50] uppercase">
              {t("eyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl">
              {t("heading")}
            </h2>
          </div>

          {/* Truthful non-statistical metrics row */}
          <dl className="grid grid-cols-3 gap-4 rounded-2xl border border-[#090d12]/15 bg-white p-4 text-center shadow-xs lg:col-span-5">
            <div>
              <dt className="text-[11px] font-medium text-[#253342] uppercase">
                {t("facts.languagesLabel")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#090d12]">3</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#253342] uppercase">
                {t("facts.ageLabel")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#090d12]">18+</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#253342] uppercase">
                {t("facts.coreLabel")}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#135e50]">₹0</dd>
            </div>
          </dl>
        </div>

        <div
          ref={galleryRef}
          className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3"
        >
          <ParallaxColumn
            items={GALLERY_COLUMNS[0]}
            y={yCol1}
            reducedMotion={reducedMotion}
          />
          <ParallaxColumn
            items={GALLERY_COLUMNS[1]}
            y={yCol2}
            reducedMotion={reducedMotion}
            className="md:pt-12"
          />
          <ParallaxColumn
            items={GALLERY_COLUMNS[2]}
            y={yCol3}
            reducedMotion={reducedMotion}
            className="hidden md:flex"
          />
        </div>
      </div>
    </section>
  );
}
