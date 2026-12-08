import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { NotificationsView } from "@/components/admin/notifications-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminNotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.cms.manage");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/notifications`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  return <NotificationsView />;
}
