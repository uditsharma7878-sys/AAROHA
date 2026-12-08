"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { Lock, Pause, Play, Shield, Sparkles, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFinePointer, useReducedMotionPref } from "@/lib/motion-prefs";
import { TiltCard } from "./tilt-card";

const BENTO_ITEMS = [
  { key: "ageGate", Icon: UserCheck },
  { key: "rls", Icon: Lock },
  { key: "crisis", Icon: Shield },
  { key: "memory", Icon: Sparkles },
] as const;

const GROUNDING_NODES = [
  { key: "breathe", x: -78, y: -34, tone: "bg-[#244254] text-white" },
  { key: "pause", x: 74, y: -38, tone: "bg-[#2e6f64] text-white" },
  {
    key: "notice",
    x: -46,
    y: 42,
    tone: "bg-white text-[#1c3847] border border-stone-300",
  },
  { key: "reflect", x: 58, y: 38, tone: "bg-[#e8eff3] text-[#1c3847]" },
] as const;

function PhysicsBubble({
  label,
  baseX,
  baseY,
  tone,
  pointerRef,
  activeInView,
  reducedMotion,
  onSelect,
  selected,
}: {
  label: string;
  baseX: number;
  baseY: number;
  tone: string;
  pointerRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
  activeInView: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
  selected: boolean;
}) {
  const targetX = useMotionValue(baseX);
  const targetY = useMotionValue(baseY);
  const springX = useSpring(targetX, {
    stiffness: 110,
    damping: 16,
    mass: 0.9,
  });
  const springY = useSpring(targetY, {
    stiffness: 110,
    damping: 16,
    mass: 0.9,
  });

  useEffect(() => {
    if (reducedMotion || !activeInView) {
      targetX.set(baseX);
      targetY.set(baseY);
      return;
    }

    let frame = 0;
    const step = (time: number) => {
      const floatX = Math.sin(time * 0.0009 + baseX) * 7;
      const floatY = Math.cos(time * 0.0011 + baseY) * 7;
      let repelX = 0;
      let repelY = 0;

      if (pointerRef.current.active) {
        const dx = baseX - pointerRef.current.x;
        const dy = baseY - pointerRef.current.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110 && dist > 1) {
          const force = ((110 - dist) / 110) * 28;
          repelX = (dx / dist) * force;
          repelY = (dy / dist) * force;
        }
      }

      targetX.set(baseX + floatX + repelX);
      targetY.set(baseY + floatY + repelY);
      frame = window.requestAnimationFrame(step);
    };

    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [activeInView, baseX, baseY, pointerRef, reducedMotion, targetX, targetY]);

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      style={
        reducedMotion
          ? { transform: `translate(${baseX}px, ${baseY}px)` }
          : { x: springX, y: springY }
      }
      whileHover={reducedMotion ? {} : { scale: 1.07 }}
      whileTap={reducedMotion ? {} : { scale: 0.96 }}
      aria-pressed={selected}
      className={`absolute rounded-full px-4 py-2 text-xs font-medium shadow-xs transition-shadow focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none ${tone} ${
        selected ? "ring-2 ring-[#b85d43] ring-offset-2" : ""
      }`}
    >
      {label}
    </motion.button>
  );
}

/**
 * CalmSanctuarySection combines:
 * - Animated ambient background gradients (GPU-only)
 * - Staggered Bento grid reveal with 3D perspective TiltCard hover
 * - Guided SVG path-draw breathing mandala
 * - Spring-physics grounding cluster
 */
export function CalmSanctuarySection() {
  const t = useTranslations("public.sanctuary");
  const reducedMotion = useReducedMotionPref();
  const isFine = useFinePointer();

  const [breathPlaying, setBreathPlaying] = useState(true);
  const [selectedPrompt, setSelectedPrompt] = useState<string>("breathe");
  const [clusterInView, setClusterInView] = useState(false);
  const clusterRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    if (!clusterRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first) setClusterInView(first.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(clusterRef.current);
    return () => io.disconnect();
  }, []);

  const handleClusterMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isFine || reducedMotion || !clusterRef.current) return;
    const rect = clusterRef.current.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - (rect.left + rect.width / 2),
      y: e.clientY - (rect.top + rect.height / 2),
      active: true,
    };
  };

  const handleClusterLeave = () => {
    pointerRef.current.active = false;
  };

  const activeBreath = breathPlaying && !reducedMotion;

  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-28">
      {/* Subtle studio ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-[-8%] h-80 w-80 rounded-full bg-[#f5cd47]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-6%] bottom-0 h-80 w-80 rounded-full bg-[#135e50]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#135e50] uppercase">
            {t("eyebrow")}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#090d12] sm:text-4xl">
            {t("heading")}
          </h2>
          <p className="mt-3 text-base text-[#253342]">{t("subheading")}</p>
        </div>

        {/* Staggered Bento Grid with 3D Hover Tilt */}
        <motion.div
          initial={reducedMotion ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            hidden: {},
            visible: {
              transition: { staggerChildren: 0.08 },
            },
          }}
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {BENTO_ITEMS.map(({ key, Icon }) => (
            <motion.div
              key={key}
              variants={
                reducedMotion
                  ? {}
                  : {
                      hidden: { opacity: 0, y: 18 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.5, ease: "easeOut" },
                      },
                    }
              }
            >
              <TiltCard className="h-full rounded-3xl border border-[#090d12]/15 bg-[#f4f7fb] p-6 shadow-xs">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#090d12] text-[#f5cd47]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#090d12]">
                  {t(`grid.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#253342]">
                  {t(`grid.${key}.body`)}
                </p>
              </TiltCard>
            </motion.div>
          ))}
        </motion.div>

        {/* Interactive SVG Breathing Lotus + Spring Physics Grounding */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* SVG Path Draw & Breathing Ring */}
          <div className="flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium tracking-[0.14em] text-[#3b667d] uppercase">
                  {t("svg.kicker")}
                </p>
                <h3 className="mt-1.5 text-xl font-medium text-[#16232b]">
                  {t("svg.title")}
                </h3>
                <p className="mt-1.5 text-sm text-[#4d5e68]">{t("svg.body")}</p>
              </div>
              <button
                type="button"
                onClick={() => setBreathPlaying((p) => !p)}
                aria-label={breathPlaying ? t("svg.pause") : t("svg.play")}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-300 bg-[#faf8f5] text-[#1c3847] hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
              >
                {breathPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="mt-6 flex items-center justify-center py-2">
              <svg
                width="180"
                height="180"
                viewBox="0 0 180 180"
                fill="none"
                role="img"
                aria-label={t("svg.aria")}
              >
                <motion.circle
                  cx="90"
                  cy="90"
                  r="72"
                  stroke="#3b667d"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                  animate={
                    activeBreath
                      ? {
                          scale: [0.92, 1.06, 0.92],
                          opacity: [0.35, 0.75, 0.35],
                        }
                      : {}
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  style={{ transformOrigin: "90px 90px" }}
                />
                <motion.circle
                  cx="90"
                  cy="90"
                  r="52"
                  stroke="#2e6f64"
                  strokeWidth="2"
                  initial={reducedMotion ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.6, ease: "easeInOut" }}
                />
                <motion.path
                  d="M90 36 C100 62 118 80 144 90 C118 100 100 118 90 144 C80 118 62 100 36 90 C62 80 80 62 90 36 Z"
                  stroke="#1c3847"
                  strokeWidth="1.8"
                  fill="#e8eff3"
                  fillOpacity="0.55"
                  initial={
                    reducedMotion ? false : { pathLength: 0, scale: 0.94 }
                  }
                  whileInView={{ pathLength: 1 }}
                  animate={
                    activeBreath ? { scale: [0.94, 1.05, 0.94] } : { scale: 1 }
                  }
                  viewport={{ once: true }}
                  transition={{
                    pathLength: { duration: 1.8, ease: "easeInOut" },
                    scale: { duration: 8, repeat: Infinity, ease: "easeInOut" },
                  }}
                  style={{ transformOrigin: "90px 90px" }}
                />
              </svg>
            </div>
          </div>

          {/* Spring Physics Interactive Grounding Cluster */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#090d12]/15 bg-[#f4f7fb] p-6 shadow-xs sm:p-8">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#135e50] uppercase">
                {t("physics.kicker")}
              </p>
              <h3 className="mt-1.5 text-xl font-semibold text-[#090d12]">
                {t("physics.title")}
              </h3>
              <p className="mt-1.5 text-sm text-[#253342]">
                {t("physics.body")}
              </p>
            </div>

            <div
              ref={clusterRef}
              onPointerMove={handleClusterMove}
              onPointerLeave={handleClusterLeave}
              className="relative mt-5 flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#090d12]/15 bg-white"
            >
              {GROUNDING_NODES.map((node) => (
                <PhysicsBubble
                  key={node.key}
                  label={t(`physics.nodes.${node.key}.label`)}
                  baseX={node.x}
                  baseY={node.y}
                  tone={node.tone}
                  pointerRef={pointerRef}
                  activeInView={clusterInView}
                  reducedMotion={reducedMotion}
                  selected={selectedPrompt === node.key}
                  onSelect={() => setSelectedPrompt(node.key)}
                />
              ))}
            </div>

            <p className="mt-4 rounded-xl bg-white/90 px-4 py-2.5 text-sm text-[#1c3847]">
              {t(`physics.nodes.${selectedPrompt}.prompt`)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
