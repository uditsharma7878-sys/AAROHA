import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AuditView } from "@/components/admin/audit-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminAuditPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.audit.read");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/audit`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  return <AuditView />;
}
