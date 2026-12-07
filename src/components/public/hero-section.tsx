"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Menu,
  Pause,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { useReducedMotionPref } from "@/lib/motion-prefs";
import { HeroWebGLBackdrop } from "./hero-webgl";
import { MagneticWrapper } from "./magnetic-button";
import { StaggeredTextReveal } from "./staggered-text-reveal";

const HERO_SLIDES = [
  {
    src: "/images/hero-portrait.jpg",
    key: "slide1",
  },
  {
    src: "/images/story-journal.jpg",
    key: "slide2",
  },
  {
    src: "/images/story-sanctuary.jpg",
    key: "slide3",
  },
] as const;

export function HeroSection() {
  const t = useTranslations("public.hero");
  const tNav = useTranslations("nav");
  const reducedMotion = useReducedMotionPref();
  const [activeSlide, setActiveSlide] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (reducedMotion || !autoPlay) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [reducedMotion, autoPlay]);

  const currentSlide = HERO_SLIDES[activeSlide] ?? HERO_SLIDES[0];

  const stepSlide = (delta: number) => {
    setActiveSlide(
      (prev) => (prev + delta + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  };

  return (
    <section className="relative overflow-hidden pb-16 sm:pb-24">
      <HeroWebGLBackdrop />

      {/* Transparent editorial top bar */}
      <header className="relative z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pt-5 pb-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg px-1 py-0.5 text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="text-white"
          >
            <path
              d="M18 4C20 11 25 16 32 18C25 20 20 25 18 32C16 25 11 20 4 18C11 16 16 11 18 4Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
          <span className="text-base font-medium tracking-wide">AAROH</span>
        </Link>

        <nav
          aria-label="Public navigation"
          className="hidden flex-wrap items-center gap-5 text-sm text-white/90 md:flex"
        >
          <a
            href="#pillars"
            className="group relative rounded-sm py-1 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <span>{t("navPillars")}</span>
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100"
            />
          </a>
          <a
            href="#ecosystem"
            className="group relative rounded-sm py-1 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <span>{t("navEcosystem")}</span>
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100"
            />
          </a>
          <Link
            href="/crisis"
            className="group relative rounded-sm py-1 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <span>{t("navCrisis")}</span>
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100"
            />
          </Link>
        </nav>

        <div className="flex flex-wrap items-center gap-2.5">
          <LocaleSwitcher />
          <MagneticWrapper className="hidden sm:inline-block">
            <Link
              href="/app"
              data-cursor="button"
              className="inline-flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-xs font-medium text-[#1c3847] shadow-xs transition-colors hover:bg-[#faf8f5] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:text-sm"
            >
              <span>{tNav("wellness")}</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#244254] text-white">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </MagneticWrapper>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            data-hydrated={mounted ? "true" : "false"}
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Calm Animated Slide-Over Navigation Menu */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex justify-end bg-[#16232b]/60 backdrop-blur-xs"
                onClick={() => setMenuOpen(false)}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Site navigation"
                  initial={reducedMotion ? {} : { x: "100%" }}
                  animate={{ x: 0 }}
                  exit={reducedMotion ? {} : { x: "100%" }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex h-full w-full max-w-sm flex-col justify-between bg-[#1c3847] p-6 text-white shadow-2xl"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium tracking-[0.2em] uppercase">
                      AAROH
                    </span>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      aria-label="Close navigation menu"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <nav
                    className="flex flex-col gap-3"
                    aria-label="Drawer navigation"
                  >
                    {[
                      { href: "/app", label: tNav("wellness") },
                      { href: "/internship", label: tNav("internship") },
                      { href: "/professional", label: tNav("professional") },
                      { href: "/admin", label: tNav("admin") },
                      { href: "/crisis", label: t("navCrisis") },
                    ].map((item, idx) => (
                      <motion.div
                        key={item.href}
                        initial={reducedMotion ? false : { opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 + idx * 0.05 }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-base font-light transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight
                            className="h-4 w-4 text-white/70"
                            aria-hidden="true"
                          />
                        </Link>
                      </motion.div>
                    ))}
                  </nav>

                  <p className="text-xs text-white/65">{t("badge18Plus")}</p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Main Hero Content */}
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pt-8 sm:px-6 lg:grid-cols-12 lg:pt-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-white uppercase backdrop-blur-xs">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("eyebrow")}</span>
          </div>

          <h1 className="mt-6 text-4xl font-light tracking-tight text-white sm:text-5xl lg:text-6xl">
            <StaggeredTextReveal text={t("headlineLine1")} />
            <br />
            <StaggeredTextReveal
              text={t("headlineLine2")}
              delay={0.18}
              className="font-normal text-[#f4efe8]"
            />
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
            {t("subtitle")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <MagneticWrapper>
              <Link
                href="/app"
                data-cursor="button"
                className="inline-flex items-center gap-2.5 rounded-full bg-white py-2 pr-2 pl-5 text-sm font-medium text-[#1c3847] shadow-sm transition-colors hover:bg-[#faf8f5] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3b667d] focus-visible:outline-none"
              >
                <span>{t("ctaPrimary")}</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#244254] text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </MagneticWrapper>

            <Link
              href="/crisis"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/45 bg-white/10 px-5 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{t("ctaSecondary")}</span>
            </Link>
          </div>

          {/* Truthful non-statistical launch badges (replaces fake 1M+ metric) */}
          <div className="mt-9 flex flex-wrap items-center gap-3 text-xs text-white/90">
            <span className="rounded-full border border-white/25 bg-[#1c3847]/35 px-3 py-1">
              {t("badge18Plus")}
            </span>
            <span className="rounded-full border border-white/25 bg-[#1c3847]/35 px-3 py-1">
              {t("badgeFree")}
            </span>
            <span className="rounded-full border border-white/25 bg-[#1c3847]/35 px-3 py-1">
              {t("badgeFlags")}
            </span>
          </div>
        </div>

        {/* Hero Editorial Slider */}
        <div className="lg:col-span-5">
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={t("sliderLabel")}
            data-cursor="slider"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") stepSlide(-1);
              if (e.key === "ArrowRight") stepSlide(1);
            }}
            className="relative overflow-hidden rounded-3xl border border-white/30 bg-[#234152]/40 shadow-xl backdrop-blur-xs focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <div className="relative aspect-[4/5] w-full">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <div
                    key={slide.key}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      isActive ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                  >
                    <Image
                      src={slide.src}
                      alt={t(`slides.${slide.key}.alt`)}
                      fill
                      priority={idx === 0}
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover"
                    />
                  </div>
                );
              })}

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#16232b]/85 via-[#16232b]/40 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <p className="text-[11px] font-medium tracking-[0.14em] text-white/80 uppercase">
                  {t(`slides.${currentSlide.key}.kicker`)}
                </p>
                <p className="mt-1 text-base leading-snug font-medium">
                  {t(`slides.${currentSlide.key}.caption`)}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {HERO_SLIDES.map((slide, idx) => (
                      <button
                        key={slide.key}
                        type="button"
                        onClick={() => setActiveSlide(idx)}
                        aria-label={`Slide ${idx + 1}`}
                        aria-current={idx === activeSlide ? "true" : undefined}
                        className={`h-2 rounded-full transition-all focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none ${
                          idx === activeSlide
                            ? "w-6 bg-white"
                            : "w-2 bg-white/45 hover:bg-white/75"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepSlide(-1)}
                      aria-label={t("prevSlide")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white hover:bg-black/45 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoPlay((p) => !p)}
                      aria-label={autoPlay ? t("pauseSlider") : t("playSlider")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white hover:bg-black/45 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                      {autoPlay ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSlide(1)}
                      aria-label={t("nextSlide")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white hover:bg-black/45 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
