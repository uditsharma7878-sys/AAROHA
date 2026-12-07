"use client";

import { useReducedMotionPref } from "@/lib/motion-prefs";

interface StaggeredTextRevealProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * Lightweight word-level reveal safe for Latin and Devanagari scripts.
 * Uses compositor-only CSS keyframes to keep critical hero JS minimal.
 */
export function StaggeredTextReveal({
  text,
  className = "",
  delay = 0,
}: StaggeredTextRevealProps) {
  const reducedMotion = useReducedMotionPref();
  const words = text.split(" ");

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden pb-[0.08em] align-bottom"
        >
          <span
            className="aaroh-word-rise inline-block"
            style={{
              animationDelay: `${Math.round((delay + index * 0.045) * 1000)}ms`,
            }}
          >
            {word}
            {index < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </span>
  );
}
