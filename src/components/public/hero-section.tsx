import { ArrowUpRight, HeartHandshake, ShieldCheck } from "lucide-react";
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
      src: "/images/hero-portrait.webp",
      alt: t("slides.slide1.alt"),
      kicker: t("slides.slide1.kicker"),
      caption: t("slides.slide1.caption"),
    },
    {
      src: "/images/story-journal.webp",
      alt: t("slides.slide2.alt"),
      kicker: t("slides.slide2.kicker"),
      caption: t("slides.slide2.caption"),
    },
    {
      src: "/images/story-sanctuary.webp",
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
    <section className="relative overflow-hidden pb-16 sm:pb-24">
      <HeroWebGLBackdrop />

      {/* Transparent editorial top bar */}
      <header className="relative z-20 mx-auto flex min-h-[108px] max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 pt-4 pb-3 sm:min-h-[72px] sm:flex-nowrap sm:gap-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg px-1 py-0.5 text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <svg
            width="26"
            height="26"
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
          className="hidden items-center gap-5 text-sm text-white/95 md:flex"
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

        <div className="order-3 flex w-full justify-end sm:order-none sm:w-auto">
          <LocaleSwitcher />
        </div>

        <div className="flex shrink-0 items-center gap-2">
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
          <HeroMenuTrigger items={drawerItems} footerNote={t("badge18Plus")} />
        </div>
      </header>

      {/* Main Hero Content */}
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pt-8 sm:px-6 lg:grid-cols-12 lg:pt-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#1c3847]/40 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-white uppercase">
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

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/95 sm:text-lg">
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
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/45 bg-[#1c3847]/45 px-5 text-sm font-medium text-white transition-colors hover:bg-[#1c3847]/65 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{t("ctaSecondary")}</span>
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-3 text-xs text-white/95">
            <span className="rounded-full border border-white/25 bg-[#1c3847]/45 px-3 py-1">
              {t("badge18Plus")}
            </span>
            <span className="rounded-full border border-white/25 bg-[#1c3847]/45 px-3 py-1">
              {t("badgeFree")}
            </span>
            <span className="rounded-full border border-white/25 bg-[#1c3847]/45 px-3 py-1">
              {t("badgeFlags")}
            </span>
          </div>
        </div>

        {/* Hero Editorial Slider */}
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
    </section>
  );
}
