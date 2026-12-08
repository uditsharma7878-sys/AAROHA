import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { CmsView } from "@/components/admin/cms-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminCmsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.cms.manage");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/cms`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  return <CmsView />;
}
