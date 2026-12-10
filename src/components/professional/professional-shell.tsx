"use client";

import * as React from "react";
import {
  Bell,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Home,
  Settings,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RoleKey } from "@/modules/rbac";

const PRO_NAV_LINKS = [
  { href: "/professional", key: "application", Icon: ClipboardCheck },
  { href: "/professional/profile", key: "profile", Icon: UserCheck },
  { href: "/professional/availability", key: "availability", Icon: CalendarDays },
  { href: "/professional/appointments", key: "appointments", Icon: CalendarClock },
  { href: "/professional/notifications", key: "notifications", Icon: Bell },
  { href: "/professional/settings", key: "settings", Icon: Settings },
] as const;

export function ProfessionalShell({
  children,
  mode,
  displayName,
  roles,
}: {
  children: React.ReactNode;
  mode: "supabase" | "local_preview";
  displayName: string;
  roles: readonly RoleKey[];
}) {
  const t = useTranslations("professionalPortal.nav");
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#090d12]">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/professional"
              className="inline-flex items-center gap-2 rounded-lg px-1 py-0.5 font-semibold tracking-tight text-[#090d12] focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#135e50] text-xs font-bold text-white">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>AAROH</span>
              <span className="text-xs font-normal text-[#4d5e68]">
                / {t("portalTitle")}
              </span>
            </Link>

            <Badge variant={mode === "supabase" ? "success" : "warning"}>
              {mode === "supabase" ? t("modeLive") : t("modePreview")}
            </Badge>

            {roles.map((r) => (
              <Badge key={r} variant="neutral">
                {r}
              </Badge>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden text-xs font-medium text-[#253342] sm:inline">
              {displayName}
            </span>
            <LocaleSwitcher />
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#090d12] hover:bg-stone-50"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t("publicHome")}</span>
            </Link>
          </div>
        </div>

        <nav
          aria-label={t("navAria")}
          className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 pb-2.5 sm:flex-wrap sm:px-6"
        >
          {PRO_NAV_LINKS.map(({ href, key, Icon }) => {
            const active =
              href === "/professional"
                ? pathname === "/professional"
                : pathname.startsWith(href);
            return (
              <Link
                key={key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none sm:text-[13px]",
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
