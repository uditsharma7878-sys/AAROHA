import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { ModerationView } from "@/components/admin/moderation-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminModerationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.moderation.manage");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/moderation`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  return <ModerationView />;
}
