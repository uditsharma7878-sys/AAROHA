import { setRequestLocale } from "next-intl/server";
import { CalmSanctuarySection } from "@/components/public/calm-sanctuary-section";
import { CommunityWalkCanvas } from "@/components/public/community-walk-canvas";
import { EcosystemCarousel } from "@/components/public/ecosystem-carousel";
import { HeroSection } from "@/components/public/hero-section";
import { ParallaxSanctuary } from "@/components/public/parallax-sanctuary";
import { StickyStoryStack } from "@/components/public/sticky-story-stack";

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
      <StickyStoryStack />
      <ParallaxSanctuary />
      <CalmSanctuarySection />
      <EcosystemCarousel />
      <CommunityWalkCanvas />
    </main>
  );
}
