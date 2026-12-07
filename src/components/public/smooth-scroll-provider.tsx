"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useReducedMotionPref } from "@/lib/motion-prefs";

/**
 * Provides smooth inertial scrolling (Lenis) synced with GSAP ScrollTrigger
 * exclusively on public website routes, plus a subtle top progress indicator.
 * Disabled automatically when prefers-reduced-motion is enabled.
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const reducedMotion = useReducedMotionPref();
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const updateProgress = () => {
      if (!progressRef.current) return;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
      progressRef.current.style.transform = `scaleX(${ratio})`;
    };

    if (reducedMotion) {
      window.addEventListener("scroll", updateProgress, { passive: true });
      updateProgress();
      return () => window.removeEventListener("scroll", updateProgress);
    }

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

    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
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
