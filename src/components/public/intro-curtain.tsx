"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useReducedMotionPref } from "@/lib/motion-prefs";

const INTRO_STORAGE_KEY = "aaroh_intro_seen_v1";

/**
 * Short, calm, skippable session-once intro veil (< 1.5s).
 * Automatically bypassed under prefers-reduced-motion or repeat views in the same session.
 */
export function IntroCurtain() {
  const t = useTranslations("public.intro");
  const reducedMotion = useReducedMotionPref();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") {
      setVisible(false);
      return;
    }

    try {
      if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1") {
        setVisible(false);
        return;
      }
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures in strict privacy browsers.
    }

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1350);

    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.35, ease: "easeOut" },
          }}
          className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#234152] px-6 text-white"
          style={{ pointerEvents: "auto" }}
          role="dialog"
          aria-modal="true"
          aria-label={t("label")}
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="flex flex-col items-center text-center"
          >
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
            <p className="text-lg font-light tracking-[0.24em] uppercase">
              AAROH
            </p>
            <p className="mt-2 text-sm text-white/75">{t("tagline")}</p>
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="mt-6 rounded-full border border-white/30 px-4 py-1.5 text-xs tracking-wider text-white/90 uppercase transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              {t("skip")}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
