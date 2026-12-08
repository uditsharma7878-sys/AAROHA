import { setRequestLocale } from "next-intl/server";
import { MoodTrackerView } from "@/components/wellness/mood-view";

export default async function WellnessMoodPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MoodTrackerView />;
}
