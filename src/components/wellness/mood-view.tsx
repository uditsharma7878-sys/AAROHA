"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { MoodTrendChart } from "./mood-trend-chart";
import { useWellnessStore } from "./wellness-store";

const EMOTION_TAGS = [
  "calm",
  "hopeful",
  "tired",
  "anxious",
  "overwhelmed",
  "grateful",
] as const;

export function MoodTrackerView() {
  const t = useTranslations("wellnessApp.mood");
  const { pushToast } = useToast();
  const { moods, addMood, deleteMood } = useWellnessStore();

  const [moodScore, setMoodScore] = React.useState(3);
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);
  const [note, setNote] = React.useState("");
  const [rangeDays, setRangeDays] = React.useState<7 | 30>(7);
  const [saving, setSaving] = React.useState(false);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleAddMood = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addMood({
        moodScore,
        emotionTags: selectedTags,
        note,
      });
      setSelectedTags([]);
      setNote("");
      pushToast({ title: t("savedToast"), tone: "success" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#090d12] sm:text-3xl">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-[#253342]">{t("pageSubtitle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-stone-200 bg-white lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              {t("logTitle")}
            </CardTitle>
            <CardDescription>{t("logSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddMood} className="space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-medium text-[#253342]">
                  {t("scoreLabel")}
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMoodScore(n)}
                      aria-pressed={moodScore === n}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
                        moodScore === n
                          ? "border-[#135e50] bg-[#135e50] text-white"
                          : "border-stone-300 bg-white text-[#090d12] hover:bg-stone-50"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-[#253342]">
                  {t("tagsLabel")}
                </span>
                <div className="flex flex-wrap gap-2">
                  {EMOTION_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#090d12] bg-[#090d12] text-[#f5cd47]"
                            : "border-stone-300 bg-white text-[#253342] hover:bg-stone-50"
                        }`}
                      >
                        {t(`tags.${tag}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <FormField id="mood-note" label={t("noteLabel")}>
                <Textarea
                  id="mood-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("notePlaceholder")}
                />
              </FormField>

              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? t("saving") : t("submitMood")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-stone-200 bg-white lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg font-semibold">
                  {t("chartTitle")}
                </CardTitle>
                <CardDescription>{t("chartSubtitle")}</CardDescription>
              </div>
              <div className="inline-flex rounded-xl border border-stone-200 bg-[#f8fafc] p-1">
                {([7, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setRangeDays(d)}
                    aria-pressed={rangeDays === d}
                    className={`rounded-lg px-3 py-1 text-xs font-medium ${
                      rangeDays === d
                        ? "bg-[#135e50] text-white"
                        : "text-[#253342]"
                    }`}
                  >
                    {d === 7 ? t("weekly") : t("monthly")}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <MoodTrendChart moods={moods} days={rangeDays} />
          </CardContent>
        </Card>
      </div>

      {/* History */}
      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            {t("historyTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {moods.length === 0 ? (
            <EmptyState
              title={t("emptyHistoryTitle")}
              description={t("emptyHistoryBody")}
            />
          ) : (
            <ul className="divide-y divide-stone-200">
              {moods.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success">{entry.moodScore} / 5</Badge>
                      <span className="text-xs text-[#4d5e68]">
                        {new Date(entry.recordedAt).toLocaleString()}
                      </span>
                    </div>
                    {entry.emotionTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {entry.emotionTags.map((tag) => (
                          <Badge key={tag} variant="neutral">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {entry.note && (
                      <p className="pt-1 text-sm text-[#090d12]">
                        {entry.note}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMood(entry.id)}
                    aria-label={t("deleteEntry")}
                  >
                    <Trash2
                      className="h-4 w-4 text-rose-700"
                      aria-hidden="true"
                    />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
