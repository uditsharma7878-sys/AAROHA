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
      <PageTransition>{children}</PageTransition>
      <PublicFooter />
    </SmoothScrollProvider>
  );
}
