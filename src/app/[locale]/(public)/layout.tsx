import { PublicFooter } from "@/components/public/public-footer";
import { PageTransition } from "@/components/public/page-transition";
import { PublicShellEnhancers } from "@/components/public/public-shell-enhancers";
import { SmoothScrollProvider } from "@/components/public/smooth-scroll-provider";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SmoothScrollProvider>
      <PublicShellEnhancers />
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
