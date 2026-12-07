"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useReducedMotionPref } from "@/lib/motion-prefs";

export interface HeroSlideItem {
  src: string;
  alt: string;
  kicker: string;
  caption: string;
}

export function HeroSlider({
  slides,
  sliderLabel,
  prevLabel,
  nextLabel,
  pauseLabel,
  playLabel,
}: {
  slides: readonly HeroSlideItem[];
  sliderLabel: string;
  prevLabel: string;
  nextLabel: string;
  pauseLabel: string;
  playLabel: string;
}) {
  const reducedMotion = useReducedMotionPref();
  const [activeSlide, setActiveSlide] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (reducedMotion || !autoPlay) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [reducedMotion, autoPlay, slides.length]);

  const currentSlide = slides[activeSlide] ?? slides[0]!;
  const stepSlide = (delta: number) => {
    setActiveSlide((prev) => (prev + delta + slides.length) % slides.length);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={sliderLabel}
      data-cursor="slider"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") stepSlide(-1);
        if (e.key === "ArrowRight") stepSlide(1);
      }}
      className="relative overflow-hidden rounded-3xl border border-white/30 bg-[#234152]/65 shadow-xl focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
    >
      <div className="relative aspect-[4/5] w-full">
        <Image
          key={currentSlide.src}
          src={currentSlide.src}
          alt={currentSlide.alt}
          fill
          priority={activeSlide === 0}
          sizes="(max-width: 1024px) 100vw, 40vw"
          className="object-cover"
        />

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#16232b]/85 via-[#16232b]/40 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <p className="text-[11px] font-medium tracking-[0.14em] text-white/85 uppercase">
            {currentSlide.kicker}
          </p>
          <p className="mt-1 text-base leading-snug font-medium">
            {currentSlide.caption}
          </p>

          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {slides.map((slide, idx) => (
                <button
                  key={slide.src + idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  aria-current={idx === activeSlide ? "true" : undefined}
                  className="inline-flex h-7 min-w-7 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-2 rounded-full transition-all ${
                      idx === activeSlide
                        ? "w-6 bg-white"
                        : "w-2 bg-white/55 hover:bg-white/80"
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepSlide(-1)}
                aria-label={prevLabel}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white hover:bg-black/45 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setAutoPlay((p) => !p)}
                aria-label={autoPlay ? pauseLabel : playLabel}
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
                aria-label={nextLabel}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white hover:bg-black/45 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
