"use client";

import dynamic from "next/dynamic";
import { useCanUseWebGL, useReducedMotionPref } from "@/lib/motion-prefs";

const LazyWebGLCanvas = dynamic(() => import("./hero-webgl-canvas"), {
  ssr: false,
  loading: () => null,
});

/**
 * Renders the calm misty CSS backdrop immediately for fast LCP, and lazily
 * layers the Three.js WebGL shader/particles only on capable devices without
 * reduced-motion or low-bandwidth constraints.
 */
export function HeroWebGLBackdrop() {
  const reducedMotion = useReducedMotionPref();
  const canUseWebGL = useCanUseWebGL(reducedMotion);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#2f5468] via-[#4a7488] via-65% to-[#faf8f5]"
    >
      <div className="absolute -top-24 right-[-10%] h-[36rem] w-[36rem] rounded-full bg-[#8fb1be]/20 blur-3xl" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-[#faf8f5]" />
      {canUseWebGL && <LazyWebGLCanvas />}
    </div>
  );
}
