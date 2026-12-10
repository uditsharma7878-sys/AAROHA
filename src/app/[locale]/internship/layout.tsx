import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { InternshipShell } from "@/components/internship/internship-shell";
import { requireInternshipPageAccess } from "@/lib/supabase/internship-auth";

export default async function InternshipPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const guard = await requireInternshipPageAccess();

  if (guard.kind === "unauthenticated") {
    redirect(`/${locale}/auth/login?next=/internship`);
  }

  if (guard.kind === "onboarding_required") {
    redirect(`/${locale}/onboarding`);
  }

  if (guard.kind === "forbidden") {
    return (
      <main
        id="main-content"
        className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4 py-12"
      >
        <Card className="w-full max-w-lg border-rose-200 bg-white">
          <CardHeader>
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-[#090d12]">
              403 · Internship Portal Access Restricted
            </h1>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#253342]">
            <p>{guard.reason}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/app"
                className="rounded-xl bg-[#135e50] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f4c41]"
              >
                Return to /app
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-[#090d12] hover:bg-stone-50"
              >
                Public Home
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  const { actor } = guard;
  return (
    <InternshipShell
      mode={actor.mode}
      displayName={actor.displayName}
      roles={actor.roles}
    >
      {children}
    </InternshipShell>
  );
}
