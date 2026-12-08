"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Reveal } from "@/components/motion";
import { useReducedMotionPref } from "@/lib/motion-prefs";

const APPROACH_STEPS = [
  {
    key: "pacing",
    num: "/001",
    image: "/images/indian-hero-window.webp",
  },
  {
    key: "everyday",
    num: "/002",
    image: "/images/indian-man-reflection.webp",
  },
  {
    key: "privacy",
    num: "/003",
    image: "/images/indian-student-campus.webp",
  },
  {
    key: "honesty",
    num: "/004",
    image: "/images/indian-circle-tea.webp",
  },
] as const;

export function ApproachSwitcherSection() {
  const t = useTranslations("public.approach");
  const reducedMotion = useReducedMotionPref();
  const [activeIndex, setActiveIndex] = React.useState(0);

  const currentStep = APPROACH_STEPS[activeIndex] ?? APPROACH_STEPS[0];

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#135e50] uppercase">
            {t("eyebrow")}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl">
            {t("heading")}
          </h2>
        </Reveal>

        <div className="mt-10 grid items-stretch gap-6 rounded-3xl border border-[#090d12]/15 bg-[#f4f7fb] p-4 shadow-xs sm:p-8 lg:grid-cols-12">
          {/* Interactive Numbered Approach Switcher */}
          <div className="flex flex-col justify-center space-y-2.5 lg:col-span-7">
            {APPROACH_STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={step.key}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-expanded={isActive}
                  className={`w-full rounded-2xl border p-4 text-left transition-all focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none sm:p-5 ${
                    isActive
                      ? "border-[#090d12] bg-[#090d12] text-white shadow-md"
                      : "border-[#090d12]/15 bg-white text-[#090d12] hover:border-[#090d12]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          isActive ? "text-[#f5cd47]" : "text-[#135e50]"
                        }`}
                      >
                        {step.num}
                      </span>
                      <span className="text-base font-semibold sm:text-lg">
                        {t(`steps.${step.key}.title`)}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                        isActive
                          ? "rotate-180 text-[#f5cd47]"
                          : "text-[#090d12]"
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  {isActive && (
                    <p className="mt-3 pl-10 text-sm leading-relaxed text-stone-200">
                      {t(`steps.${step.key}.body`)}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Synchronized Crossfading Moving Photograph */}
          <div className="relative min-h-[300px] overflow-hidden rounded-2xl border-2 border-[#090d12]/20 bg-[#090d12] lg:col-span-5 lg:min-h-[420px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.image}
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0.45, scale: 1.07 }
                }
                animate={
                  reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1.01 }
                }
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0.35, scale: 0.99 }
                }
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                <Image
                  src={currentStep.image}
                  alt={t(`steps.${currentStep.key}.alt`)}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#090d12]/90 via-[#090d12]/45 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <span className="font-mono text-[11px] font-semibold text-[#f5cd47]">
                {currentStep.num}
              </span>
              <p className="mt-0.5 text-sm font-medium text-white">
                {t(`steps.${currentStep.key}.caption`)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
