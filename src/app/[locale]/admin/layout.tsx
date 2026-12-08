import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminPortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const guard = await requireAdminPageAccess("admin.access");

  if (guard.kind === "unauthenticated") {
    redirect(`/${locale}/auth/login?next=/admin`);
  }

  if (guard.kind === "forbidden") {
    return <AdminAccessDenied reason={guard.reason} />;
  }

  const { actor } = guard;
  return (
    <AdminShell
      mode={actor.mode}
      displayName={actor.displayName}
      roles={actor.roles}
    >
      {children}
    </AdminShell>
  );
}
