"use client";

import { useEffect, useRef, useState } from "react";
import { useFinePointer, useReducedMotionPref } from "@/lib/motion-prefs";

type CursorVariant = "default" | "link" | "button" | "slider";

/**
 * Calm desktop fine-pointer cursor ring that adapts on interactive elements.
 * Never mounts on touch devices or when prefers-reduced-motion is active.
 */
export function CustomCursor() {
  const isFine = useFinePointer();
  const reducedMotion = useReducedMotionPref();
  const cursorRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>("default");

  useEffect(() => {
    if (!isFine || reducedMotion) return;

    let rafId = 0;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;

    const animate = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(animate);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest(
        "[data-cursor], a, button, [role='button']"
      ) as HTMLElement | null;

      if (!interactive) {
        setVariant("default");
        return;
      }

      const explicit = interactive.dataset.cursor as CursorVariant | undefined;
      if (explicit) {
        setVariant(explicit);
      } else if (interactive.tagName === "A") {
        setVariant("link");
      } else {
        setVariant("button");
      }
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [isFine, reducedMotion]);

  if (!isFine || reducedMotion) {
    return null;
  }

  const sizeClass =
    variant === "slider"
      ? "h-12 w-12 border-[#2e6f64] bg-[#2e6f64]/10"
      : variant === "button"
        ? "h-10 w-10 border-[#3b667d] bg-[#3b667d]/10"
        : variant === "link"
          ? "h-8 w-8 border-[#1c3847]/70 bg-white/10"
          : "h-5 w-5 border-[#3b667d]/50 bg-transparent";

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-50 -translate-x-1/2 -translate-y-1/2 rounded-full border backdrop-blur-[1px] transition-[width,height,background-color,border-color,opacity] duration-200 ${sizeClass} ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {variant === "slider" && (
        <span className="flex h-full w-full items-center justify-center text-[9px] font-medium tracking-widest text-[#1c3847] uppercase">
          Drag
        </span>
      )}
    </div>
  );
}
