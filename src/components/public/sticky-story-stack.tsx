"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import { KineticPhoto } from "@/components/motion";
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
    image: "/images/indian-hero-window.webp",
    badge: "01",
  },
  {
    key: "journal",
    image: "/images/story-journal.webp",
    badge: "02",
  },
  {
    key: "internship",
    image: "/images/indian-student-campus.webp",
    badge: "03",
  },
  {
    key: "sanctuary",
    image: "/images/indian-elder-terrace.webp",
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
            scale: 0.9,
            opacity: 0.14,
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
      ref={containerRef}
      className="relative bg-[#090d12] py-20 text-white sm:py-26"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#f5cd47]/40 bg-[#f5cd47]/10 px-3.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#f5cd47] uppercase">
            <span>{t("eyebrow")}</span>
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {t("heading")}
          </h2>
          <p className="mt-3 text-base text-stone-300">{t("subheading")}</p>
        </div>
      </div>

      {enablePinnedScroll ? (
        <div
          ref={stageRef}
          className="mt-8 flex h-[92svh] w-full items-center justify-center overflow-hidden px-4 sm:px-6"
        >
          <div className="relative h-[74svh] w-full max-w-4xl overflow-hidden rounded-3xl border border-white/20 bg-[#090d12] shadow-2xl">
            {STORY_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.key}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="group absolute inset-0 overflow-hidden rounded-3xl bg-[#16232b]"
              >
                <Image
                  src={pillar.image}
                  alt={t(`items.${pillar.key}.alt`)}
                  fill
                  sizes="(max-width: 1024px) 92vw, 896px"
                  className="object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#090d12] via-[#090d12]/55 to-transparent"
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
              <KineticPhoto
                src={pillar.image}
                alt={t(`items.${pillar.key}.alt`)}
                sizes="(max-width: 640px) 100vw, 50vw"
                mode="parallax"
                aspectClassName="aspect-[16/10] w-full"
              />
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
