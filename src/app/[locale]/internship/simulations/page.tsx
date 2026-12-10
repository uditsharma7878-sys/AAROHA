import { setRequestLocale } from "next-intl/server";
import { SimulationsView } from "@/components/internship/simulations-view";

export default async function InternshipSimulationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SimulationsView />;
}
