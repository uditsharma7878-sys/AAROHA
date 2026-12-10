"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMotionPreference } from "@/components/motion/motion-provider";

/**
 * Global footer switch allowing visitors to turn site animations on or off
 * independently of their OS prefers-reduced-motion setting.
 */
export function MotionFooterToggle() {
  const t = useTranslations("public.footer");
  const { userMotionEnabled, osReducedMotion, toggleMotion } =
    useMotionPreference();

  const effectiveOn = userMotionEnabled && !osReducedMotion;

  return (
    <button
      type="button"
      onClick={toggleMotion}
      aria-pressed={effectiveOn}
      disabled={osReducedMotion}
      className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
      <span>
        {osReducedMotion
          ? t("motionOsReduced")
          : effectiveOn
            ? t("motionOn")
            : t("motionOff")}
      </span>
    </button>
  );
}
