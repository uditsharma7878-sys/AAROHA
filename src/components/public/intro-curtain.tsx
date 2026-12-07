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
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#234152] px-6 text-white transition-opacity duration-400 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t("label")}
    >
      <div className="flex flex-col items-center text-center">
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-4 text-white/90"
        >
          <path
            d="M18 4C20 11 25 16 32 18C25 20 20 25 18 32C16 25 11 20 4 18C11 16 16 11 18 4Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        <p className="text-lg font-light tracking-[0.24em] uppercase">AAROH</p>
        <p className="mt-2 text-sm text-white/75">{t("tagline")}</p>
        <button
          type="button"
          onClick={() => setPhase("hidden")}
          className="mt-6 rounded-full border border-white/30 px-4 py-1.5 text-xs tracking-wider text-white/90 uppercase transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          {t("skip")}
        </button>
      </div>
    </div>
  );
}
