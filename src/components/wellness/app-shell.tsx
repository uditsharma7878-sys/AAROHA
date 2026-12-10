"use client";

import * as React from "react";
import {
  Activity,
  BookOpen,
  Bot,
  CalendarClock,
  ClipboardCheck,
  Home,
  LayoutDashboard,
  NotebookPen,
  Shield,
  Wind,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useWellnessStore } from "./wellness-store";

const APP_NAV_LINKS = [
  { href: "/app", key: "dashboard", Icon: LayoutDashboard },
  { href: "/app/companion", key: "companion", Icon: Bot },
  { href: "/app/mood", key: "mood", Icon: Activity },
  { href: "/app/journal", key: "journal", Icon: NotebookPen },
  { href: "/app/assessments", key: "assessments", Icon: ClipboardCheck },
  { href: "/app/exercises", key: "exercises", Icon: Wind },
  { href: "/app/resources", key: "resources", Icon: BookOpen },
  { href: "/app/appointments", key: "appointments", Icon: CalendarClock },
  { href: "/app/settings", key: "settings", Icon: Shield },
] as const;

export function WellnessShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("wellnessApp.nav");
  const pathname = usePathname();
  const { mode, displayName } = useWellnessStore();

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#090d12]">
      {/* Calm Functional Portal Header (No WebGL, No Scroll Hijacking) */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-lg px-1 py-0.5 font-semibold tracking-tight text-[#090d12] focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#135e50] text-xs font-bold text-white">
                ✦
              </span>
              <span>AAROH</span>
              <span className="text-xs font-normal text-[#4d5e68]">
                / {t("portalTitle")}
              </span>
            </Link>

            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              {mode === "supabase" ? t("modeLive") : t("modePreview")}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden text-xs font-medium text-[#253342] sm:inline">
              {displayName}
            </span>
            <LocaleSwitcher />
            <Link
              href="/onboarding"
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#090d12] hover:bg-stone-50"
            >
              {t("onboardingLink")}
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#090d12] hover:bg-stone-50"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t("publicHome")}</span>
            </Link>
          </div>
        </div>

        {/* Uncluttered Single-Row Portal Tabs */}
        <nav
          aria-label={t("navAria")}
          className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 pb-2.5 sm:flex-wrap sm:px-6"
        >
          {APP_NAV_LINKS.map(({ href, key, Icon }) => {
            const active =
              href === "/app" ? pathname === "/app" : pathname.startsWith(href);
            return (
              <Link
                key={key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none sm:text-sm",
                  active
                    ? "bg-[#135e50] text-white"
                    : "text-[#253342] hover:bg-stone-100"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t(`links.${key}`)}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        {children}
      </main>
    </div>
  );
}
