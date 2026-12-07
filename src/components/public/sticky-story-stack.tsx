"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import { useReducedMotionPref } from "@/lib/motion-prefs";

/**
 * StickyStoryStack — Rebuilt from Skiper UI `skiper17` (StickyCard002)
 * Adapted cleanly for AAROH with Tailwind tokens, accessible captions,
 * scoped GSAP cleanup, and mobile / prefers-reduced-motion fallback.
 * Attribution: Inspired by Skiper UI (https://skiper-ui.com) by @gurvinder-singh02.
 */

const STORY_PILLARS = [
  {
    key: "companion",
    image: "/images/hero-portrait.jpg",
    badge: "01",
  },
  {
    key: "journal",
    image: "/images/story-journal.jpg",
    badge: "02",
  },
  {
    key: "internship",
    image: "/images/story-learning.jpg",
    badge: "03",
  },
  {
    key: "sanctuary",
    image: "/images/story-sanctuary.jpg",
    badge: "04",
  },
] as const;

export function StickyStoryStack() {
  const t = useTranslations("public.pillars");
  const reducedMotion = useReducedMotionPref();
  const [isDesktop, setIsDesktop] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const enablePinnedScroll = isDesktop && !reducedMotion;

  useGSAP(
    () => {
      if (!enablePinnedScroll || !stageRef.current) return;

      gsap.registerPlugin(ScrollTrigger);
      const cards = cardRefs.current.filter((el): el is HTMLDivElement =>
        Boolean(el)
      );
      if (cards.length < 2) return;

      gsap.set(cards[0]!, { yPercent: 0, scale: 1, rotation: 0 });
      for (let i = 1; i < cards.length; i++) {
        gsap.set(cards[i]!, { yPercent: 105, scale: 1, rotation: 0 });
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (cards.length - 1) * 0.85}`,
          pin: true,
          scrub: 0.6,
          pinSpacing: true,
          invalidateOnRefresh: true,
        },
      });

      for (let i = 0; i < cards.length - 1; i++) {
        const current = cards[i];
        const next = cards[i + 1];
        if (!current || !next) continue;

        tl.to(
          current,
          {
            scale: 0.86,
            rotation: 2.5,
            opacity: 0.72,
            duration: 1,
            ease: "none",
          },
          i
        );
        tl.to(next, { yPercent: 0, duration: 1, ease: "none" }, i);
      }

      const observer = new ResizeObserver(() => {
        ScrollTrigger.refresh();
      });
      if (containerRef.current) {
        observer.observe(containerRef.current);
      }

      return () => {
        observer.disconnect();
        tl.kill();
      };
    },
    { scope: containerRef, dependencies: [enablePinnedScroll] }
  );

  return (
    <section
      id="pillars"
      ref={containerRef}
      className="relative bg-[#faf8f5] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#e8eff3] px-3.5 py-1 text-[11px] font-medium tracking-[0.14em] text-[#1c3847] uppercase">
            <span>{t("eyebrow")}</span>
          </p>
          <h2 className="mt-4 text-3xl font-light tracking-tight text-[#16232b] sm:text-4xl">
            {t("heading")}
          </h2>
          <p className="mt-3 text-base text-[#4d5e68]">{t("subheading")}</p>
        </div>
      </div>

      {enablePinnedScroll ? (
        <div
          ref={stageRef}
          className="mt-8 flex h-[92svh] w-full items-center justify-center overflow-hidden px-4 sm:px-6"
        >
          <div className="relative h-[74svh] w-full max-w-4xl overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-lg">
            {STORY_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.key}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="absolute inset-0 overflow-hidden rounded-3xl bg-[#16232b]"
              >
                <Image
                  src={pillar.image}
                  alt={t(`items.${pillar.key}.alt`)}
                  fill
                  sizes="(max-width: 1024px) 92vw, 896px"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#16232b]/90 via-[#16232b]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-8 text-white sm:p-10">
                  <span className="inline-flex rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-medium tracking-wider">
                    {pillar.badge} · {t(`items.${pillar.key}.tag`)}
                  </span>
                  <h3 className="mt-3 text-2xl font-medium sm:text-3xl">
                    {t(`items.${pillar.key}.title`)}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">
                    {t(`items.${pillar.key}.body`)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 grid max-w-6xl gap-6 px-4 sm:grid-cols-2 sm:px-6">
          {STORY_PILLARS.map((pillar) => (
            <article
              key={pillar.key}
              className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xs"
            >
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src={pillar.image}
                  alt={t(`items.${pillar.key}.alt`)}
                  fill
                  sizes="(max-width: 640px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <span className="inline-flex rounded-full bg-[#e8eff3] px-2.5 py-0.5 text-xs font-medium text-[#1c3847]">
                  {pillar.badge} · {t(`items.${pillar.key}.tag`)}
                </span>
                <h3 className="mt-3 text-xl font-medium text-[#16232b]">
                  {t(`items.${pillar.key}.title`)}
                </h3>
                <p className="mt-2 text-sm text-[#4d5e68]">
                  {t(`items.${pillar.key}.body`)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
