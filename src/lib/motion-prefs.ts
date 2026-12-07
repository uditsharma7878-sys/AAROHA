"use client";

import { useEffect, useState } from "react";

interface NavigatorExtras extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

/**
 * Tracks the user's prefers-reduced-motion setting reactively.
 * Defaults to true on first SSR pass until client hydrates safely.
 */
export function useReducedMotionPref(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

/**
 * Detects desktop fine pointers (mouse/trackpad) for optional cursor effects.
 */
export function useFinePointer(): boolean {
  const [isFine, setIsFine] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setIsFine(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isFine;
}

/**
 * Evaluates whether WebGL should mount: requires WebGL context support,
 * disables on reduced motion, low-memory/low-CPU devices, and save-data/slow connections.
 */
export function useCanUseWebGL(reducedMotion: boolean): boolean {
  const [eligible, setEligible] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") {
      setEligible(false);
      return;
    }

    const nav = navigator as NavigatorExtras;
    if (nav.connection?.saveData) {
      setEligible(false);
      return;
    }
    const netType = nav.connection?.effectiveType;
    if (netType === "slow-2g" || netType === "2g") {
      setEligible(false);
      return;
    }
    if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
      setEligible(false);
      return;
    }
    if (
      typeof nav.hardwareConcurrency === "number" &&
      nav.hardwareConcurrency <= 2
    ) {
      setEligible(false);
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ||
        canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });
      setEligible(Boolean(gl));
    } catch {
      setEligible(false);
    }
  }, [reducedMotion]);

  return eligible;
}
