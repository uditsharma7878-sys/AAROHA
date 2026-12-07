import { getTranslations } from "next-intl/server";
import { HeartHandshake } from "lucide-react";
import { Link } from "@/i18n/navigation";

/**
 * Persistent top crisis banner rendered on every public and portal page
 * so immediate help pathways are always one click away and always free.
 */
export async function PersistentCrisisBar() {
  const t = await getTranslations("crisisBar");

  return (
    <div
      role="region"
      aria-label={t("aria")}
      className="border-b border-[#b85d43]/25 bg-[#fdf4f1] px-4 py-1.5 text-center text-xs text-[#6b2f1f]"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2">
        <HeartHandshake
          className="h-3.5 w-3.5 shrink-0 text-[#b85d43]"
          aria-hidden="true"
        />
        <span>{t("prompt")}</span>
        <Link
          href="/crisis"
          className="rounded-xs font-semibold underline decoration-[#b85d43] underline-offset-2 hover:text-[#4e1f13] focus-visible:ring-2 focus-visible:ring-[#b85d43] focus-visible:outline-none"
        >
          {t("cta")}
        </Link>
      </div>
    </div>
  );
}
