"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  hi: "हिन्दी",
  mr: "मराठी",
};

export function LocaleSwitcher() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white p-1"
      role="group"
      aria-label="Language switcher"
    >
      {(Object.keys(LOCALE_LABELS) as AppLocale[]).map((targetLocale) => {
        const active = locale === targetLocale;
        return (
          <button
            key={targetLocale}
            type="button"
            onClick={() => router.replace(pathname, { locale: targetLocale })}
            aria-pressed={active}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:outline-none ${
              active
                ? "bg-teal-800 text-white"
                : "text-stone-700 hover:bg-stone-100"
            }`}
          >
            {LOCALE_LABELS[targetLocale]}
          </button>
        );
      })}
    </div>
  );
}
