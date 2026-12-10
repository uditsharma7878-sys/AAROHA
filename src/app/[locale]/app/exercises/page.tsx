import { setRequestLocale } from "next-intl/server";
import { ExercisesView } from "@/components/wellness/exercises-view";

export default async function WellnessExercisesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ExercisesView />;
}
