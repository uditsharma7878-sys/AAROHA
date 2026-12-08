"use client";

import * as React from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useFinePointer, useReducedMotionPref } from "@/lib/motion-prefs";
import { cn } from "@/lib/utils";

export type KineticPhotoMode =
  "kenburns" | "parallax" | "reveal" | "hover-depth";

export interface KineticPhotoProps {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  mode?: KineticPhotoMode;
  className?: string;
  imageClassName?: string;
  aspectClassName?: string;
}

/**
 * KineticPhoto wraps next/image inside an overflow-hidden frame with
 * calm GPU-only motion (Ken Burns drift, scroll-linked internal parallax,
 * viewport reveal, or fine-pointer micro-depth). Respects prefers-reduced-motion
 * and the global AAROH footer motion toggle.
 */
export function KineticPhoto({
  src,
  alt,
  sizes,
  priority = false,
  mode = "parallax",
  className,
  imageClassName,
  aspectClassName = "aspect-[4/5]",
}: KineticPhotoProps) {
  const reducedMotion = useReducedMotionPref();
  const isFine = useFinePointer();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [hoverOffset, setHoverOffset] = React.useState({ x: 0, y: 0 });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      reducedMotion ||
      !isFine ||
      mode !== "hover-depth" ||
      !containerRef.current
    ) {
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setHoverOffset({ x: nx * -8, y: ny * -8 });
  };

  const handlePointerLeave = () => {
    if (hoverOffset.x !== 0 || hoverOffset.y !== 0) {
      setHoverOffset({ x: 0, y: 0 });
    }
  };

  if (reducedMotion) {
    return (
      <div
        ref={containerRef}
        className={cn("relative overflow-hidden", aspectClassName, className)}
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className={cn("object-cover", imageClassName)}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "group relative overflow-hidden",
        aspectClassName,
        className
      )}
    >
      {mode === "kenburns" && (
        <motion.div
          className="absolute inset-0 will-change-transform"
          animate={{
            scale: [1.01, 1.07, 1.01],
            x: ["-0.8%", "0.8%", "-0.8%"],
          }}
          transition={{
            duration: 14,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            className={cn("object-cover", imageClassName)}
          />
        </motion.div>
      )}

      {mode === "parallax" && (
        <motion.div
          style={{ y: parallaxY, scale: 1.13 }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            className={cn(
              "object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]",
              imageClassName
            )}
          />
        </motion.div>
      )}

      {mode === "reveal" && (
        <motion.div
          initial={{ scale: 1.09, opacity: 0.9 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            className={cn(
              "object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]",
              imageClassName
            )}
          />
        </motion.div>
      )}

      {mode === "hover-depth" && (
        <motion.div
          animate={{
            x: hoverOffset.x,
            y: hoverOffset.y,
            scale: hoverOffset.x !== 0 || hoverOffset.y !== 0 ? 1.05 : 1.01,
          }}
          transition={{
            type: "spring",
            stiffness: 160,
            damping: 24,
            mass: 0.8,
          }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            className={cn("object-cover", imageClassName)}
          />
        </motion.div>
      )}
    </div>
  );
}
