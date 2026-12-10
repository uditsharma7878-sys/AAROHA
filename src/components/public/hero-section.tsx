import {
  ArrowDown,
  ArrowUpRight,
  HeartHandshake,
  ShieldCheck,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { HeroMenuTrigger } from "./hero-menu-trigger";
import { HeroSlider, type HeroSlideItem } from "./hero-slider";
import { HeroWebGLBackdrop } from "./hero-webgl";
import { MagneticWrapper } from "./magnetic-button";
import { StaggeredTextReveal } from "./staggered-text-reveal";

export async function HeroSection() {
  const t = await getTranslations("public.hero");
  const tNav = await getTranslations("nav");

  const slides: readonly HeroSlideItem[] = [
    {
      src: "/images/indian-hero-window.webp",
      alt: t("slides.slide1.alt"),
      kicker: t("slides.slide1.kicker"),
      caption: t("slides.slide1.caption"),
    },
    {
      src: "/images/indian-session-support.webp",
      alt: t("slides.slide2.alt"),
      kicker: t("slides.slide2.kicker"),
      caption: t("slides.slide2.caption"),
    },
    {
      src: "/images/indian-man-reflection.webp",
      alt: t("slides.slide3.alt"),
      kicker: t("slides.slide3.kicker"),
      caption: t("slides.slide3.caption"),
    },
  ];

  const drawerItems = [
    { href: "/app", label: tNav("wellness") },
    { href: "/internship", label: tNav("internship") },
    { href: "/professional", label: tNav("professional") },
    { href: "/admin", label: tNav("admin") },
    { href: "/trust", label: t("navTrust") },
    { href: "/crisis", label: t("navCrisis") },
    { href: "/auth/login", label: t("navLogin") },
    { href: "/auth/register", label: t("navRegister") },
  ] as const;

  return (
    <section className="relative overflow-hidden bg-[#f5cd47] pb-16 text-[#090d12] sm:pb-24">
      <HeroWebGLBackdrop />

      {/* Subtle architectural brushstroke ribbon kept clear of headline copy */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 360"
        fill="none"
        className="pointer-events-none absolute top-14 right-0 left-0 z-[5] hidden h-auto w-full opacity-90 sm:block"
      >
        <path
          d="M 520 65 C 760 220, 1020 35, 1480 170"
          stroke="#090d12"
          strokeWidth="14"
          strokeLinecap="round"
          strokeOpacity="0.82"
        />
        <path
          d="M 560 95 C 800 245, 1060 65, 1480 198"
          stroke="#090d12"
          strokeWidth="4"
          strokeLinecap="round"
          strokeOpacity="0.35"
        />
      </svg>

      {/* Studio high-contrast top bar */}
      <header className="relative z-20 mx-auto flex min-h-[108px] max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 pt-4 pb-3 sm:min-h-[72px] sm:gap-3 sm:px-6 lg:flex-nowrap">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#090d12]/30 bg-white/80 px-3 py-1 text-[#090d12] shadow-2xs backdrop-blur-xs focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#090d12] text-[10px] font-bold text-[#f5cd47]"
          >
            ✦
          </span>
          <span className="text-sm font-bold tracking-tight">
            AAR<span className="font-editorial-italic font-normal">OH</span>
          </span>
        </Link>

        <nav
          aria-label="Public navigation"
          className="hidden items-center gap-2 lg:flex"
        >
          <a
            href="#pillars"
            className="whitespace-nowrap rounded-full border border-[#090d12]/45 bg-white/75 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#090d12] uppercase transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
          >
            {t("navPillars")}
          </a>
          <a
            href="#ecosystem"
            className="whitespace-nowrap rounded-full border border-[#090d12]/45 bg-white/75 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#090d12] uppercase transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
          >
            {t("navEcosystem")}
          </a>
          <Link
            href="/crisis"
            className="whitespace-nowrap rounded-full border border-[#090d12]/45 bg-white/75 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#090d12] uppercase transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
          >
            {t("navCrisis")}
          </Link>
        </nav>

        <div className="order-3 flex w-full justify-end sm:order-none sm:w-auto">
          <LocaleSwitcher />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <MagneticWrapper className="hidden sm:inline-block">
            <Link
              href="/app"
              data-cursor="button"
              className="inline-flex items-center gap-2 rounded-full bg-[#090d12] py-1.5 pr-1.5 pl-4 text-xs font-medium text-white shadow-sm transition-colors hover:bg-[#1a2430] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none sm:text-sm"
            >
              <span>{tNav("wellness")}</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#f5cd47] text-[#090d12]">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </MagneticWrapper>
          <HeroMenuTrigger
            items={drawerItems}
            footerNote={t("badge18Plus")}
            className="border-[#090d12]/50 bg-white/85 text-[#090d12] hover:bg-[#090d12] hover:text-[#f5cd47]"
          />
        </div>
      </header>

      {/* Edge-to-Edge Buttermax Mixed Display Band */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-3 sm:px-6 sm:pt-6">
        <div
          aria-hidden="true"
          className="flex items-baseline justify-between select-none"
        >
          <p className="text-[15vw] leading-[0.86] font-extrabold tracking-[-0.05em] text-[#090d12] sm:text-[118px] lg:text-[148px]">
            Aar
            <span className="font-editorial-italic font-normal tracking-[-0.02em]">
              oh
            </span>
          </p>
          <span className="hidden rounded-full border border-[#090d12] bg-white/85 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#090d12] uppercase md:inline-flex">
            18+ · EN / HI / MR
          </span>
        </div>
      </div>

      {/* Main Hero Editorial & Floating Media Grid */}
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 sm:px-6 lg:grid-cols-12 lg:pt-8">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#090d12]/35 bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#090d12] uppercase shadow-2xs backdrop-blur-xs">
            <ShieldCheck
              className="h-3.5 w-3.5 text-[#135e50]"
              aria-hidden="true"
            />
            <span>{t("eyebrow")}</span>
          </div>

          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#090d12] sm:text-5xl lg:text-6xl">
            <StaggeredTextReveal text={t("headlineLine1")} />
            <br />
            <StaggeredTextReveal
              text={t("headlineLine2")}
              delay={0.18}
              className="font-editorial-italic font-normal text-[#090d12]"
            />
          </h1>

          <p className="mt-5 max-w-xl rounded-2xl bg-white/65 p-4 text-base leading-relaxed font-medium text-[#141e28] shadow-2xs backdrop-blur-xs sm:bg-transparent sm:p-0 sm:text-lg sm:shadow-none">
            {t("subtitle")}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <MagneticWrapper>
              <Link
                href="/app"
                data-cursor="button"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#090d12] py-2 pr-2 pl-5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#1a2430] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5cd47] focus-visible:outline-none"
              >
                <span>{t("ctaPrimary")}</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5cd47] text-[#090d12]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </MagneticWrapper>

            <Link
              href="/crisis"
              className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-[#090d12] bg-white/90 px-5 text-sm font-semibold text-[#090d12] shadow-xs transition-colors hover:bg-[#090d12] hover:text-[#f5cd47] focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{t("ctaSecondary")}</span>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2.5 text-xs font-medium">
            <span className="rounded-full bg-[#090d12] px-3.5 py-1.5 text-[#f5cd47]">
              {t("badge18Plus")}
            </span>
            <span className="rounded-full border border-[#090d12]/35 bg-white/90 px-3.5 py-1.5 text-[#090d12]">
              {t("badgeFree")}
            </span>
            <span className="rounded-full border border-[#090d12]/35 bg-white/90 px-3.5 py-1.5 text-[#090d12]">
              {t("badgeFlags")}
            </span>
          </div>
        </div>

        {/* Hero Framed Moving Photography Dock */}
        <div className="lg:col-span-5">
          <HeroSlider
            slides={slides}
            sliderLabel={t("sliderLabel")}
            prevLabel={t("prevSlide")}
            nextLabel={t("nextSlide")}
            pauseLabel={t("pauseSlider")}
            playLabel={t("playSlider")}
          />
        </div>
      </div>

      {/* Centered studio downward scroll indicator */}
      <div className="relative z-10 mt-10 flex justify-center">
        <a
          href="#who-we-are"
          aria-label="Scroll to Who We Are"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#090d12] bg-white/85 text-[#090d12] transition-transform hover:translate-y-1 focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none"
        >
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
