"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  hi: "हिन्दी",
  mr: "मराठी",
};

export function LocaleSwitcher() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-[#090d12]/30 bg-white/95 p-1 shadow-2xs"
      role="group"
      aria-label="Language switcher"
    >
      {(Object.keys(LOCALE_LABELS) as AppLocale[]).map((targetLocale) => {
        const active = locale === targetLocale;
        return (
          <Link
            key={targetLocale}
            href={pathname}
            locale={targetLocale}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none ${
              active
                ? "bg-[#090d12] text-[#f5cd47]"
                : "text-[#090d12] hover:bg-[#090d12]/10"
            }`}
          >
            {LOCALE_LABELS[targetLocale]}
          </Link>
        );
      })}
    </div>
  );
}
