import { CustomCursor } from "@/components/public/custom-cursor";
import { IntroCurtain } from "@/components/public/intro-curtain";
import { PageTransition } from "@/components/public/page-transition";
import { PublicFooter } from "@/components/public/public-footer";
import { SmoothScrollProvider } from "@/components/public/smooth-scroll-provider";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SmoothScrollProvider>
      <IntroCurtain />
      <CustomCursor />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#1c3847] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <PageTransition>{children}</PageTransition>
      <PublicFooter />
    </SmoothScrollProvider>
  );
}
