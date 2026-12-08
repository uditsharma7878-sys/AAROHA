import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { ReviewsView } from "@/components/admin/reviews-view";
import { requireAdminPageAccess } from "@/lib/supabase/admin-auth";

export default async function AdminReviewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const guard = await requireAdminPageAccess("admin.reviews.decide");
  if (guard.kind === "unauthenticated")
    redirect(`/${locale}/auth/login?next=/admin/reviews`);
  if (guard.kind === "forbidden")
    return <AdminAccessDenied reason={guard.reason} />;
  return <ReviewsView />;
}
