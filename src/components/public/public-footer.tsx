import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MotionFooterToggle } from "./motion-footer-toggle";

export async function PublicFooter() {
  const t = await getTranslations("footer");
  const tPub = await getTranslations("public.footer");

  return (
    <footer className="border-t border-white/15 bg-[#090d12] text-stone-200">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="text-lg font-bold tracking-wide text-[#f5cd47]">
              AAR<span className="font-editorial-italic font-normal">OH</span>
            </p>
            <p className="mt-2 max-w-md text-sm text-stone-300">
              {tPub("mission")}
            </p>
            <p className="mt-3 text-xs text-stone-300">{t("disclaimer")}</p>
            <div className="mt-5">
              <MotionFooterToggle />
            </div>
          </div>

          <div>
            <h2 className="text-xs font-medium tracking-wider text-stone-300 uppercase">
              {tPub("portalsHeading")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/app" className="hover:text-white">
                  /app
                </Link>
              </li>
              <li>
                <Link href="/internship" className="hover:text-white">
                  /internship
                </Link>
              </li>
              <li>
                <Link href="/professional" className="hover:text-white">
                  /professional
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white">
                  /admin
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-white">
                  {tPub("loginLink")}
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-white">
                  {tPub("registerLink")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-medium tracking-wider text-stone-300 uppercase">
              {tPub("safetyHeading")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/crisis" className="hover:text-white">
                  {tPub("crisisLink")}
                </Link>
              </li>
              <li>
                <Link href="/trust" className="hover:text-white">
                  {tPub("trustLink")}
                </Link>
              </li>
              <li>
                <Link href="/legal/privacy" className="hover:text-white">
                  {tPub("privacyLink")}
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className="hover:text-white">
                  {tPub("termsLink")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-stone-300 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("copyright")}</p>
          <p>{tPub("credits")}</p>
        </div>
      </div>
    </footer>
  );
}
