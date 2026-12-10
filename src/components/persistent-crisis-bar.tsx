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
      className="border-b border-[#090d12]/15 bg-[#090d12] px-4 py-1.5 text-center text-xs text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2">
        <HeartHandshake
          className="h-3.5 w-3.5 shrink-0 text-[#f5cd47]"
          aria-hidden="true"
        />
        <span className="text-stone-200">{t("prompt")}</span>
        <Link
          href="/crisis"
          className="rounded-xs font-semibold text-[#f5cd47] underline decoration-[#f5cd47] underline-offset-2 hover:text-white focus-visible:ring-2 focus-visible:ring-[#f5cd47] focus-visible:outline-none"
        >
          {t("cta")}
        </Link>
      </div>
    </div>
  );
}
