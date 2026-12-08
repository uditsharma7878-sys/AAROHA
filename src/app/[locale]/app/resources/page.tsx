import { setRequestLocale } from "next-intl/server";
import { ResourcesLibraryView } from "@/components/wellness/resources-view";

export default async function WellnessResourcesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ResourcesLibraryView />;
}
