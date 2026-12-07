import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { RegisterFormCard } from "@/components/auth/auth-forms";
import { LocaleSwitcher } from "@/components/locale-switcher";

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tStub = await getTranslations("portalStub");

  return (
    <main
      id="main-content"
      className="min-h-screen bg-[#faf8f5] px-4 py-10 sm:px-6"
    >
      <div className="mx-auto mb-8 flex max-w-4xl items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm font-medium text-[#1c3847] hover:bg-stone-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {tStub("backHome")}
        </Link>
        <LocaleSwitcher />
      </div>

      <RegisterFormCard />
    </main>
  );
}
