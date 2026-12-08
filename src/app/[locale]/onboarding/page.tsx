import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/auth/onboarding-wizard";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthenticatedWellnessContext } from "@/modules/auth/session";

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getAuthenticatedWellnessContext();

  if (session.mode === "supabase" && !session.authenticated) {
    redirect(`/${locale}/auth/login?next=/onboarding`);
  }

  return (
    <main id="main-content" className="min-h-screen bg-[#f4f7fb] px-4 py-12">
      <OnboardingWizard
        initialDisplayName={session.profile?.displayName ?? ""}
        supabaseConfigured={isSupabaseConfigured()}
      />
    </main>
  );
}
