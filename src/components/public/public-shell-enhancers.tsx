"use client";

import dynamic from "next/dynamic";
import { useDeviceCapability } from "@/lib/motion-prefs";
import { IntroCurtain } from "./intro-curtain";

const LazyCustomCursor = dynamic(
  () => import("./custom-cursor").then((m) => m.CustomCursor),
  { ssr: false }
);

export function PublicShellEnhancers() {
  const { finePointer, isTouch, reducedMotion } = useDeviceCapability();

  return (
    <>
      <IntroCurtain />
      {finePointer && !isTouch && !reducedMotion && <LazyCustomCursor />}
    </>
  );
}
