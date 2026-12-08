"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useCanUseWebGL, useReducedMotionPref } from "@/lib/motion-prefs";

const LazyWebGLCanvas = dynamic(() => import("./hero-webgl-canvas"), {
  ssr: false,
  loading: () => null,
});

class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    // Graceful silent fallback to CSS gradient backdrop when WebGL context fails
  }

  override render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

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
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#f5cd47] via-[#f7dc7a] via-78% to-white"
    >
      <div
        className="absolute -top-24 right-[-8%] h-[34rem] w-[34rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 70%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-white" />
      {canUseWebGL && idleReady && (
        <WebGLErrorBoundary>
          <LazyWebGLCanvas />
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
