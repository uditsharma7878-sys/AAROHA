"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useReducedMotionPref } from "@/lib/motion-prefs";

const INTRO_STORAGE_KEY = "aaroh_intro_seen_v1";

/**
 * Short, calm, skippable session-once intro veil (< 1.4s) using pure CSS
 * transitions to avoid pulling animation libraries into initial critical JS.
 */
export function IntroCurtain() {
  const t = useTranslations("public.intro");
  const reducedMotion = useReducedMotionPref();
  const [phase, setPhase] = useState<"hidden" | "visible" | "fading">("hidden");

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") {
      setPhase("hidden");
      return;
    }

    try {
      if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1") {
        setPhase("hidden");
        return;
      }
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }

    setPhase("visible");
    const fadeTimer = window.setTimeout(() => setPhase("fading"), 650);
    const hideTimer = window.setTimeout(() => setPhase("hidden"), 950);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [reducedMotion]);

  if (phase === "hidden") {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090d12] px-6 text-white transition-opacity duration-400 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t("label")}
    >
      <div className="flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="mb-5 h-7 w-7 animate-pulse rounded-full bg-[#f5cd47] shadow-[0_0_28px_rgba(245,205,71,0.75)]"
        />
        <p className="text-xl font-semibold tracking-[0.28em] text-[#f5cd47] uppercase">
          AAR<span className="font-editorial-italic font-normal">OH</span>
        </p>
        <p className="mt-2 text-sm text-stone-300">{t("tagline")}</p>
        <button
          type="button"
          onClick={() => setPhase("hidden")}
          className="mt-6 rounded-full border border-[#f5cd47]/50 px-5 py-1.5 text-xs font-medium tracking-wider text-[#f5cd47] uppercase transition-colors hover:bg-[#f5cd47] hover:text-[#090d12] focus-visible:ring-2 focus-visible:ring-[#f5cd47] focus-visible:outline-none"
        >
          {t("skip")}
        </button>
      </div>
    </div>
  );
}
