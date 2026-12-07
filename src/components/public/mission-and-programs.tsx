"use client";

import { ArrowUpRight, Clock, GraduationCap, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/motion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function MissionAndProgramsSection() {
  const t = useTranslations("public.programs");

  return (
    <section className="bg-[#f1ece4]/70 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6">
        {/* Mission & Vision */}
        <Reveal>
          <div className="rounded-3xl border border-stone-200/90 bg-white p-7 shadow-xs sm:p-10">
            <p className="text-[11px] font-medium tracking-[0.16em] text-[#2e6f64] uppercase">
              {t("missionEyebrow")}
            </p>
            <h2 className="mt-2 text-3xl font-light tracking-tight text-[#16232b] sm:text-4xl">
              {t("missionHeading")}
            </h2>

            <Tabs defaultValue="mission" className="mt-6">
              <TabsList>
                <TabsTrigger value="mission">{t("tabs.mission")}</TabsTrigger>
                <TabsTrigger value="vision">{t("tabs.vision")}</TabsTrigger>
                <TabsTrigger value="trust">{t("tabs.trust")}</TabsTrigger>
              </TabsList>

              <TabsContent value="mission">
                <p className="max-w-3xl text-base leading-relaxed text-[#4d5e68]">
                  {t("missionBody")}
                </p>
              </TabsContent>
              <TabsContent value="vision">
                <p className="max-w-3xl text-base leading-relaxed text-[#4d5e68]">
                  {t("visionBody")}
                </p>
              </TabsContent>
              <TabsContent value="trust">
                <div className="space-y-4">
                  <p className="max-w-3xl text-base leading-relaxed text-[#4d5e68]">
                    {t("trustBody")}
                  </p>
                  <Link
                    href="/trust"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1c3847] underline underline-offset-4 hover:text-[#2e6f64]"
                  >
                    <span>{t("trustLink")}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </Reveal>

        {/* Internship Info + Honest Psychologists Coming Soon */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal delay={0.05}>
            <Card className="h-full border-stone-200/90 bg-white">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8eff3] text-[#1c3847]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <Badge variant="neutral">{t("internship.badge")}</Badge>
                </div>
                <CardTitle className="pt-2 text-2xl font-light">
                  {t("internship.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm leading-relaxed text-[#4d5e68]">
                <p>{t("internship.body")}</p>
                <ul className="space-y-1.5 text-[#16232b]">
                  <li>• {t("internship.point1")}</li>
                  <li>• {t("internship.point2")}</li>
                  <li>• {t("internship.point3")}</li>
                </ul>
                <div className="pt-2">
                  <Link
                    href="/internship"
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-xs font-medium text-[#1c3847] hover:bg-stone-50"
                  >
                    <span>{t("internship.cta")}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={0.1}>
            <Card className="h-full border-stone-200/90 bg-white">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <Badge variant="warning">{t("comingSoon.badge")}</Badge>
                </div>
                <CardTitle className="pt-2 text-2xl font-light">
                  {t("comingSoon.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm leading-relaxed text-[#4d5e68]">
                <p>{t("comingSoon.body")}</p>
                <Alert variant="info">
                  <AlertTitle className="flex items-center gap-1.5 text-xs uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("comingSoon.honestTitle")}
                  </AlertTitle>
                  <AlertDescription className="text-xs">
                    {t("comingSoon.honestBody")}
                  </AlertDescription>
                </Alert>
                <div className="pt-1">
                  <Link
                    href="/professional"
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-xs font-medium text-[#1c3847] hover:bg-stone-50"
                  >
                    <span>{t("comingSoon.cta")}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
