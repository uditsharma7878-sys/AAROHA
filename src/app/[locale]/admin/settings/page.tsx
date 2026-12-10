import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { SettingsBreakGlassView } from "@/components/admin/settings-breakglass-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";
import { hasPermission } from "@/modules/rbac";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.access");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/settings`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  const canInvokeBreakGlass = hasPermission(
    guard.actor.roles,
    "admin.break_glass.invoke"
  );
  return <SettingsBreakGlassView canInvokeBreakGlass={canInvokeBreakGlass} />;
}
