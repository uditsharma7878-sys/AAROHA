"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/components/motion/motion-provider";

interface NavigatorExtras extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

export interface DeviceCapability {
  reducedMotion: boolean;
  finePointer: boolean;
  isTouch: boolean;
  lowMemory: boolean;
  lowCpu: boolean;
  slowNetwork: boolean;
  webglSupported: boolean;
  canUseWebGL: boolean;
}

/**
 * Evaluates device hardware, network, pointer, WebGL, and reduced-motion capability.
 * Short-circuits before probing WebGL on touch, low-power, slow-network, or
 * reduced-motion devices so mobile never pays GPU/SwiftShader startup cost.
 */
export function useDeviceCapability(): DeviceCapability {
  const reducedMotion = useReducedMotion();
  const [caps, setCaps] = useState<
    Omit<DeviceCapability, "reducedMotion" | "canUseWebGL">
  >({
    finePointer: false,
    isTouch: false,
    lowMemory: false,
    lowCpu: false,
    slowNetwork: false,
    webglSupported: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const nav = navigator as NavigatorExtras;
    const fineMq = window.matchMedia("(pointer: fine)");
    const coarseMq = window.matchMedia("(pointer: coarse)");

    const lowMemory =
      typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2;
    const lowCpu =
      typeof nav.hardwareConcurrency === "number" &&
      nav.hardwareConcurrency <= 2;
    const netType = nav.connection?.effectiveType;
    const slowNetwork = Boolean(
      nav.connection?.saveData || netType === "slow-2g" || netType === "2g"
    );

    const evaluate = () => {
      const finePointer = fineMq.matches;
      const isDesktopViewport = window.innerWidth >= 1024;
      const isTouch = (coarseMq.matches && !finePointer) || !isDesktopViewport;

      let webglSupported = false;
      if (
        !reducedMotion &&
        finePointer &&
        !isTouch &&
        !lowMemory &&
        !lowCpu &&
        !slowNetwork
      ) {
        try {
          const canvas = document.createElement("canvas");
          const gl =
            canvas.getContext("webgl2", {
              failIfMajorPerformanceCaveat: true,
            }) ||
            canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });
          webglSupported = Boolean(gl);
        } catch {
          webglSupported = false;
        }
      }

      setCaps({
        finePointer,
        isTouch,
        lowMemory,
        lowCpu,
        slowNetwork,
        webglSupported,
      });
    };

    evaluate();
    fineMq.addEventListener("change", evaluate);
    return () => fineMq.removeEventListener("change", evaluate);
  }, [reducedMotion]);

  const canUseWebGL =
    !reducedMotion &&
    caps.webglSupported &&
    caps.finePointer &&
    !caps.isTouch &&
    !caps.lowMemory &&
    !caps.lowCpu &&
    !caps.slowNetwork;

  return {
    ...caps,
    reducedMotion,
    canUseWebGL,
  };
}

export function useReducedMotionPref(): boolean {
  return useReducedMotion();
}

export function useFinePointer(): boolean {
  return useDeviceCapability().finePointer;
}

export function useCanUseWebGL(reducedMotion: boolean): boolean {
  const caps = useDeviceCapability();
  return !reducedMotion && caps.canUseWebGL;
}
