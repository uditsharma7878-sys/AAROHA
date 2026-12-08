import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { UsersRolesView } from "@/components/admin/users-roles-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.users.manage");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/users`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  return <UsersRolesView />;
}
