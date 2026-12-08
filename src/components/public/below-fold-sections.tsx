"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const WhoWeAreSection = dynamic(
  () => import("./who-we-are-section").then((m) => m.WhoWeAreSection),
  { ssr: true }
);

const CarePathwaysSection = dynamic(
  () => import("./care-pathways-section").then((m) => m.CarePathwaysSection),
  { ssr: false }
);

const ApproachSwitcherSection = dynamic(
  () =>
    import("./approach-switcher-section").then(
      (m) => m.ApproachSwitcherSection
    ),
  { ssr: false }
);

const StickyStoryStack = dynamic(
  () => import("./sticky-story-stack").then((m) => m.StickyStoryStack),
  { ssr: false }
);

const ParallaxSanctuary = dynamic(
  () => import("./parallax-sanctuary").then((m) => m.ParallaxSanctuary),
  { ssr: false }
);

const CalmSanctuarySection = dynamic(
  () => import("./calm-sanctuary-section").then((m) => m.CalmSanctuarySection),
  { ssr: false }
);

const EcosystemCarousel = dynamic(
  () => import("./ecosystem-carousel").then((m) => m.EcosystemCarousel),
  { ssr: false }
);

const MissionAndProgramsSection = dynamic(
  () =>
    import("./mission-and-programs").then((m) => m.MissionAndProgramsSection),
  { ssr: false }
);

const FaqAndContactSection = dynamic(
  () => import("./faq-and-contact").then((m) => m.FaqAndContactSection),
  { ssr: false }
);

const CommunityWalkCanvas = dynamic(
  () => import("./community-walk-canvas").then((m) => m.CommunityWalkCanvas),
  { ssr: false }
);

function LazyBand({
  id,
  minHeightClass,
  children,
}: {
  id?: string;
  minHeightClass: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div id={id} ref={ref} className={visible ? "" : minHeightClass}>
      {visible ? children : null}
    </div>
  );
}

/**
 * Defers heavy below-the-fold animation/canvas chunks (GSAP, Motion, Embla)
 * until scrolled near the viewport so initial mobile FCP, LCP, and TBT stay fast.
 */
export function BelowFoldSections() {
  return (
    <>
      <WhoWeAreSection />
      <LazyBand minHeightClass="min-h-[520px]">
        <CarePathwaysSection />
      </LazyBand>
      <LazyBand minHeightClass="min-h-[560px]">
        <ApproachSwitcherSection />
      </LazyBand>
      <LazyBand id="pillars" minHeightClass="min-h-[600px]">
        <StickyStoryStack />
      </LazyBand>
      <LazyBand minHeightClass="min-h-[620px]">
        <ParallaxSanctuary />
      </LazyBand>
      <LazyBand minHeightClass="min-h-[680px]">
        <CalmSanctuarySection />
      </LazyBand>
      <LazyBand id="ecosystem" minHeightClass="min-h-[480px]">
        <EcosystemCarousel />
      </LazyBand>
      <LazyBand minHeightClass="min-h-[560px]">
        <MissionAndProgramsSection />
      </LazyBand>
      <LazyBand id="contact" minHeightClass="min-h-[560px]">
        <FaqAndContactSection />
      </LazyBand>
      <LazyBand minHeightClass="min-h-[420px]">
        <CommunityWalkCanvas />
      </LazyBand>
    </>
  );
}
