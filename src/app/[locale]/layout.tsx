import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { MotionPreferenceProvider } from "@/components/motion/motion-provider";
import { PersistentCrisisBar } from "@/components/persistent-crisis-bar";
import { ToastProvider } from "@/components/ui/toast";
import { routing } from "@/i18n/routing";
import "../globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans-latin",
  display: "optional",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans-devanagari",
  display: "optional",
});

export const metadata: Metadata = {
  title: "AAROH — Every mind deserves room to grow.",
  description:
    "A free, India-first mental wellness and psychology platform (18+ at launch) in English, Hindi, and Marathi.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${plusJakarta.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen bg-white text-[#090d12] antialiased selection:bg-[#f5cd47]/45 selection:text-[#090d12]">
        <NextIntlClientProvider messages={messages}>
          <MotionPreferenceProvider>
            <ToastProvider>
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#090d12] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
              >
                Skip to main content
              </a>
              <PersistentCrisisBar />
              {children}
            </ToastProvider>
          </MotionPreferenceProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
