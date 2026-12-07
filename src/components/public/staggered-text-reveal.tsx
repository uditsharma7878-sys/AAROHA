"use client";

import { motion } from "motion/react";
import { useReducedMotionPref } from "@/lib/motion-prefs";

interface StaggeredTextRevealProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * Word-level masked text reveal safe for Latin and Devanagari scripts
 * (never splits inside Indic characters/matras). Falls back immediately
 * to static text under prefers-reduced-motion.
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
          <motion.span
            className="inline-block"
            initial={{ y: "105%", opacity: 0 }}
            whileInView={{ y: "0%", opacity: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: 0.55,
              delay: delay + index * 0.045,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {word}
            {index < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
