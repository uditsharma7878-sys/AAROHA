import { setRequestLocale } from "next-intl/server";
import { BelowFoldSections } from "@/components/public/below-fold-sections";
import { HeroSection } from "@/components/public/hero-section";

export default async function PublicHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main id="main-content" className="min-h-screen bg-[#faf8f5]">
      <HeroSection />
      <BelowFoldSections />
    </main>
  );
}
