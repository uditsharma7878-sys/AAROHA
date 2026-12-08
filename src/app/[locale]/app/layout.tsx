import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { WellnessShell } from "@/components/wellness/app-shell";
import { WellnessPortalProvider } from "@/components/wellness/wellness-store";
import { getEnv } from "@/lib/env";
import { getAuthenticatedWellnessContext } from "@/modules/auth/session";
import { getFeatureFlags } from "@/modules/feature-flags";

export default async function WellnessPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getAuthenticatedWellnessContext();

  if (session.mode === "supabase") {
    if (
      session.blockedReason === "suspended" ||
      session.blockedReason === "deleted"
    ) {
      redirect(`/${locale}/auth/login?error=account_${session.blockedReason}`);
    }
    if (!session.authenticated) {
      redirect(`/${locale}/auth/login?next=/app`);
    }
    if (!session.profile?.onboarded || !session.profile.is18PlusVerified) {
      redirect(`/${locale}/onboarding`);
    }
  }

  const flags = getFeatureFlags(getEnv());

  return (
    <WellnessPortalProvider
      mode={session.mode}
      displayName={session.profile?.displayName ?? "Adult Preview"}
      initialAiMemoryOptIn={session.profile?.aiMemoryOptIn ?? false}
      appointmentsEnabled={flags.appointments}
    >
      <WellnessShell>{children}</WellnessShell>
    </WellnessPortalProvider>
  );
}
