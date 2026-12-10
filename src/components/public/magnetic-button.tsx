"use client";

import { useRef } from "react";
import { useFinePointer, useReducedMotionPref } from "@/lib/motion-prefs";
import { cn } from "@/lib/utils";

interface MagneticWrapperProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

/**
 * Applies subtle magnetic pointer pull on desktop fine pointers.
 * Uses transform-only GPU compositing and disables cleanly under reduced motion.
 */
export function MagneticWrapper({
  children,
  strength = 0.18,
  className = "",
}: MagneticWrapperProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isFine = useFinePointer();
  const reducedMotion = useReducedMotionPref();

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isFine || reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    ref.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = "translate3d(0px, 0px, 0)";
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        "inline-block transition-transform duration-300 ease-out will-change-transform",
        className
      )}
    >
      {children}
    </div>
  );
}
