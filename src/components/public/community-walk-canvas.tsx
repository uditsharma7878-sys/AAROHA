"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useTranslations } from "next-intl";
import { useReducedMotionPref } from "@/lib/motion-prefs";

/**
 * CommunityWalkCanvas — Rebuilt from Skiper UI `skiper39` (Canvas Crowd)
 * Uses a self-contained procedural figure sprite atlas (zero external broken paths),
 * caps DPR at 2, pauses via IntersectionObserver & visibilitychange, and renders
 * a calm static frame under prefers-reduced-motion.
 * Attribution: Inspired by Skiper UI (https://skiper-ui.com) by @gurvinder-singh02.
 */

const PALETTE = [
  { coat: "#244254", skin: "#C99372", hair: "#1D242B" },
  { coat: "#2E6F64", skin: "#AE7655", hair: "#272320" },
  { coat: "#517A8E", skin: "#D9AC8E", hair: "#2B2B2E" },
  { coat: "#B85D43", skin: "#8F5C41", hair: "#1A1817" },
  { coat: "#3B667D", skin: "#BD8867", hair: "#22252A" },
] as const;

interface Walker {
  spriteIndex: number;
  x: number;
  y: number;
  anchorY: number;
  scaleX: 1 | -1;
  walk: gsap.core.Timeline | null;
}

function createProceduralAtlas(): HTMLCanvasElement {
  const spriteW = 64;
  const spriteH = 112;
  const atlas = document.createElement("canvas");
  atlas.width = spriteW * PALETTE.length;
  atlas.height = spriteH;
  const ctx = atlas.getContext("2d");
  if (!ctx) return atlas;

  PALETTE.forEach((person, idx) => {
    const ox = idx * spriteW;
    // Soft ground shadow
    ctx.fillStyle = "rgba(22, 35, 43, 0.10)";
    ctx.beginPath();
    ctx.ellipse(ox + 32, 104, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = "#1c3847";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ox + 28, 72);
    ctx.lineTo(ox + 25, 100);
    ctx.moveTo(ox + 36, 72);
    ctx.lineTo(ox + 39, 100);
    ctx.stroke();

    // Kurta / Tunic torso
    ctx.fillStyle = person.coat;
    ctx.beginPath();
    ctx.roundRect(ox + 20, 38, 24, 38, 10);
    ctx.fill();

    // Hair & Head
    ctx.fillStyle = person.hair;
    ctx.beginPath();
    ctx.arc(ox + 32, 23, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = person.skin;
    ctx.beginPath();
    ctx.arc(ox + 33, 25, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  return atlas;
}

export function CommunityWalkCanvas() {
  const t = useTranslations("public.community");
  const reducedMotion = useReducedMotionPref();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const atlas = createProceduralAtlas();
    const spriteW = 64;
    const spriteH = 112;
    const walkers: Walker[] = [];

    let width = 0;
    let height = 0;
    let isVisible = true;
    let isTabVisible = document.visibilityState === "visible";

    const drawScene = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.scale(dpr, dpr);
      for (const w of walkers) {
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.scale(w.scaleX, 1);
        ctx.drawImage(
          atlas,
          w.spriteIndex * spriteW,
          0,
          spriteW,
          spriteH,
          w.scaleX === -1 ? -spriteW : 0,
          0,
          spriteW,
          spriteH
        );
        ctx.restore();
      }
      ctx.restore();
    };

    const spawnWalk = (walker: Walker) => {
      const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
      const bandOffset = Math.random() * Math.max(height * 0.42, 40);
      const baseY = Math.max(height - spriteH - 12 - bandOffset, 20);
      const startX = dir === 1 ? -spriteW - 10 : width + spriteW + 10;
      const endX = dir === 1 ? width + spriteW + 10 : -spriteW - 10;

      walker.x = startX;
      walker.y = baseY;
      walker.anchorY = baseY;
      walker.scaleX = dir;

      if (reducedMotion) {
        walker.x = Math.random() * Math.max(width - spriteW, 100);
        return null;
      }

      const duration = 12 + Math.random() * 8;
      const tl = gsap.timeline({
        onComplete: () => {
          walker.walk = spawnWalk(walker);
          walkers.sort((a, b) => a.anchorY - b.anchorY);
        },
      });
      tl.to(walker, { x: endX, duration, ease: "none" }, 0);
      tl.to(
        walker,
        {
          y: baseY - 6,
          duration: 0.36,
          repeat: Math.floor(duration / 0.36),
          yoyo: true,
          ease: "sine.inOut",
        },
        0
      );
      tl.progress(Math.random());
      return tl;
    };

    const reset = () => {
      for (const w of walkers) {
        w.walk?.kill();
      }
      walkers.length = 0;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      const count = width < 640 ? 10 : 18;
      for (let i = 0; i < count; i++) {
        const walker: Walker = {
          spriteIndex: i % PALETTE.length,
          x: 0,
          y: 0,
          anchorY: 0,
          scaleX: 1,
          walk: null,
        };
        walker.walk = spawnWalk(walker);
        walkers.push(walker);
      }
      walkers.sort((a, b) => a.anchorY - b.anchorY);
      drawScene();
    };

    const syncPlayback = () => {
      const active = isVisible && isTabVisible && !reducedMotion;
      for (const w of walkers) {
        if (active) {
          w.walk?.resume();
        } else {
          w.walk?.pause();
        }
      }
      if (active) {
        gsap.ticker.add(drawScene);
      } else {
        gsap.ticker.remove(drawScene);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first) {
          isVisible = first.isIntersecting;
          syncPlayback();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(wrapper);

    const onVisChange = () => {
      isTabVisible = document.visibilityState === "visible";
      syncPlayback();
    };
    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("resize", reset);

    reset();
    syncPlayback();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("resize", reset);
      gsap.ticker.remove(drawScene);
      for (const w of walkers) {
        w.walk?.kill();
      }
    };
  }, [reducedMotion]);

  return (
    <section className="relative overflow-hidden border-t border-[#090d12]/10 bg-gradient-to-b from-white to-[#f4f7fb] pt-16">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#135e50] uppercase">
          {t("eyebrow")}
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl">
          {t("heading")}
        </h2>
        <p className="mt-3 text-base text-[#253342]">{t("body")}</p>
      </div>

      <div ref={wrapperRef} className="relative mt-6 h-64 w-full sm:h-80">
        <canvas
          ref={canvasRef}
          aria-label={t("canvasLabel")}
          role="img"
          className="h-full w-full"
        />
      </div>
    </section>
  );
}
