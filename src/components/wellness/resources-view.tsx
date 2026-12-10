"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ResourceCategory } from "@/modules/wellness";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { useWellnessStore } from "./wellness-store";

const CATEGORIES: ReadonlyArray<"all" | ResourceCategory> = [
  "all",
  "stress",
  "sleep",
  "mindfulness",
  "boundaries",
  "study",
];

export function ResourcesLibraryView() {
  const t = useTranslations("wellnessApp.resources");
  const { resources } = useWellnessStore();

  const [category, setCategory] = React.useState<"all" | ResourceCategory>(
    "all"
  );
  const [expandedSlug, setExpandedSlug] = React.useState<string | null>(null);

  const visible = React.useMemo(() => {
    if (category === "all") return resources;
    return resources.filter((item) => item.category === category);
  }, [category, resources]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("pageSubtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              category === cat
                ? "border-[#135e50] bg-[#135e50] text-white"
                : "border-stone-300 bg-white text-[#090d12] hover:bg-stone-50"
            }`}
          >
            {t(`categories.${cat}`)}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visible.map((item) => {
            const isExpanded = expandedSlug === item.id;
            return (
              <Card key={item.id} className="border-stone-200 bg-white">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral">
                      {t(`categories.${item.category}`)}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-[#4d5e68]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("readMinutes", { minutes: item.durationMinutes })}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-lg font-semibold">
                    {item.title}
                  </CardTitle>
                  <CardDescription>{item.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {isExpanded && (
                    <p className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4 text-sm leading-relaxed text-[#253342]">
                      {item.body}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedSlug(isExpanded ? null : item.id)}
                    className="text-xs font-semibold text-[#135e50] underline underline-offset-2"
                  >
                    {isExpanded ? t("collapseGuide") : t("readGuide")}
                  </button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
