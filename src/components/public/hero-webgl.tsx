"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useCanUseWebGL, useReducedMotionPref } from "@/lib/motion-prefs";

const LazyWebGLCanvas = dynamic(() => import("./hero-webgl-canvas"), {
  ssr: false,
  loading: () => null,
});

/**
 * Renders the calm misty CSS backdrop immediately for fast LCP, and lazily
 * mounts the Three.js WebGL shader/particles after main-thread idle only on
 * capable fine-pointer devices without reduced-motion or low-bandwidth limits.
 */
export function HeroWebGLBackdrop() {
  const reducedMotion = useReducedMotionPref();
  const canUseWebGL = useCanUseWebGL(reducedMotion);
  const [idleReady, setIdleReady] = useState(false);

  useEffect(() => {
    if (!canUseWebGL) {
      setIdleReady(false);
      return;
    }

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => setIdleReady(true), {
        timeout: 600,
      });
      return () => window.cancelIdleCallback(id);
    }

    const timer = globalThis.setTimeout(() => setIdleReady(true), 250);
    return () => globalThis.clearTimeout(timer);
  }, [canUseWebGL]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#2f5468] via-[#4a7488] via-65% to-[#faf8f5]"
    >
      <div
        className="absolute -top-24 right-[-10%] h-[36rem] w-[36rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(143,177,190,0.22) 0%, rgba(143,177,190,0) 70%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-[#faf8f5]" />
      {canUseWebGL && idleReady && <LazyWebGLCanvas />}
    </div>
  );
}
