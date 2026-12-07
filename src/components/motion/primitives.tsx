"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "./motion-provider";

export interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * Calm viewport-triggered reveal using compositor opacity + translateY only.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  yOffset = 18,
}: RevealProps) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.55,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * Word-level masked text reveal safe for English and Devanagari (hi/mr).
 */
export function SplitText({ text, className = "", delay = 0 }: SplitTextProps) {
  const reducedMotion = useReducedMotion();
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
            viewport={{ once: true, amount: 0.3 }}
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

export interface ParallaxProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

/**
 * Scroll-linked vertical parallax container disabled under reduced motion.
 */
export function Parallax({
  children,
  offset = 36,
  className = "",
}: ParallaxProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={reducedMotion ? {} : { y }}>{children}</motion.div>
    </div>
  );
}

export interface PinSectionProps {
  children: React.ReactNode;
  className?: string;
  pinDistancePx?: number;
}

/**
 * Reusable GSAP ScrollTrigger pin wrapper that cleanly disables pinning on
 * reduced motion and cleans up scoped triggers on unmount.
 */
export function PinSection({
  children,
  className = "",
  pinDistancePx = 600,
}: PinSectionProps) {
  const reducedMotion = useReducedMotion();
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (reducedMotion || !scopeRef.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const trigger = ScrollTrigger.create({
        trigger: scopeRef.current,
        start: "top top",
        end: `+=${pinDistancePx}`,
        pin: true,
        pinSpacing: true,
      });
      return () => trigger.kill();
    },
    { scope: scopeRef, dependencies: [reducedMotion, pinDistancePx] }
  );

  return (
    <div ref={scopeRef} className={className}>
      {children}
    </div>
  );
}
