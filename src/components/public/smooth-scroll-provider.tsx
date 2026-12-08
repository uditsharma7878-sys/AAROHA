"use client";

import { useEffect, useRef } from "react";
import { useReducedMotionPref } from "@/lib/motion-prefs";

/**
 * Provides smooth inertial scrolling (Lenis) synced with GSAP ScrollTrigger
 * lazily on desktop fine-pointer devices only, plus a GPU scroll progress bar.
 * Automatically disabled on touch devices and reduced-motion mode.
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const reducedMotion = useReducedMotionPref();
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateProgress = () => {
      if (!progressRef.current) return;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
      progressRef.current.style.transform = `scaleX(${ratio})`;
    };

    const isCoarseTouch = window.matchMedia("(pointer: coarse)").matches;
    if (reducedMotion || isCoarseTouch) {
      window.addEventListener("scroll", updateProgress, { passive: true });
      updateProgress();
      return () => window.removeEventListener("scroll", updateProgress);
    }

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const boot = async () => {
      const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] =
        await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("lenis"),
        ]);

      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
      });

      const onLenisScroll = () => {
        ScrollTrigger.update();
        updateProgress();
      };

      lenis.on("scroll", onLenisScroll);

      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };

      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      updateProgress();

      cleanup = () => {
        gsap.ticker.remove(tick);
        lenis.off("scroll", onLenisScroll);
        lenis.destroy();
      };
    };

    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(() => void boot(), {
        timeout: 600,
      });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(idleId);
        cleanup?.();
      };
    }

    const timer = globalThis.setTimeout(() => void boot(), 200);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
      cleanup?.();
    };
  }, [reducedMotion]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] bg-transparent"
      >
        <div
          ref={progressRef}
          className="h-full origin-left bg-[#2e6f64] transition-none"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
      {children}
    </>
  );
}
