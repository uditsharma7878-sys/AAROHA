import { setRequestLocale } from "next-intl/server";
import { CommunityView } from "@/components/internship/community-view";

export default async function InternshipCommunityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CommunityView />;
}
