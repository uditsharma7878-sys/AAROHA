import { setRequestLocale } from "next-intl/server";
import { JournalView } from "@/components/wellness/journal-view";

export default async function WellnessJournalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <JournalView />;
}
