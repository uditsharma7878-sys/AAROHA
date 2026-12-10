import { setRequestLocale } from "next-intl/server";
import { ResetPasswordCard } from "@/components/auth/reset-password-form";
import { getAuthenticatedWellnessContext } from "@/modules/auth/session";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getAuthenticatedWellnessContext();

  return (
    <main id="main-content" className="min-h-screen bg-[#f4f7fb] px-4 py-16">
      <ResetPasswordCard hasRecoverySession={session.authenticated} />
    </main>
  );
}
