"use client";

import * as React from "react";
import {
  Bell,
  BookOpenText,
  ClipboardList,
  Flag,
  Home,
  LayoutDashboard,
  ScrollText,
  Settings2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RoleKey } from "@/modules/rbac";

const ADMIN_NAV_LINKS = [
  { href: "/admin", key: "overview", Icon: LayoutDashboard },
  { href: "/admin/users", key: "users", Icon: Users },
  { href: "/admin/reviews", key: "reviews", Icon: ClipboardList },
  { href: "/admin/cms", key: "cms", Icon: BookOpenText },
  { href: "/admin/moderation", key: "moderation", Icon: ShieldAlert },
  { href: "/admin/notifications", key: "notifications", Icon: Bell },
  { href: "/admin/flags", key: "flags", Icon: Flag },
  { href: "/admin/audit", key: "audit", Icon: ScrollText },
  { href: "/admin/settings", key: "settings", Icon: Settings2 },
] as const;

export function AdminShell({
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
  const t = useTranslations("adminPortal.nav");
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#090d12]">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg px-1 py-0.5 font-semibold tracking-tight text-[#090d12] focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#090d12] text-xs font-bold text-white">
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
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2.5 sm:flex-wrap sm:px-6"
        >
          {ADMIN_NAV_LINKS.map(({ href, key, Icon }) => {
            const active =
              href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(href);
            return (
              <Link
                key={key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none sm:text-[13px]",
                  active
                    ? "bg-[#090d12] text-white"
                    : "text-[#253342] hover:bg-stone-100"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t(key)}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8"
      >
        {children}
      </main>
    </div>
  );
}
