"use client";

import * as React from "react";
import { Lock, Pencil, Trash2 } from "lucide-react";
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
import { FormField, Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useWellnessStore } from "./wellness-store";

export function JournalView() {
  const t = useTranslations("wellnessApp.journal");
  const { pushToast } = useToast();
  const { journals, moods, createJournal, updateJournal, deleteJournal } =
    useWellnessStore();

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [moodEntryId, setMoodEntryId] = React.useState<string>("");
  const [tagsText, setTagsText] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setMoodEntryId("");
    setTagsText("");
  };

  const startEdit = (entry: (typeof journals)[number]) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setMoodEntryId(entry.moodEntryId ?? "");
    setTagsText(entry.tags.join(", "));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const tags = tagsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    setSaving(true);
    try {
      if (editingId) {
        await updateJournal({
          id: editingId,
          title: title.trim(),
          content: content.trim(),
          moodEntryId: moodEntryId || null,
          tags,
        });
        pushToast({ title: t("updatedToast"), tone: "success" });
      } else {
        await createJournal({
          title: title.trim(),
          content: content.trim(),
          moodEntryId: moodEntryId || null,
          tags,
        });
        pushToast({ title: t("createdToast"), tone: "success" });
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const filteredJournals = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return journals;
    return journals.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [journals, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#090d12] sm:text-3xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-1 text-sm text-[#253342]">{t("pageSubtitle")}</p>
        </div>
        <Badge variant="success" className="gap-1.5">
          <Lock className="h-3 w-3" aria-hidden="true" />
          {t("privacyBadge")}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-stone-200 bg-white lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              {editingId ? t("editTitle") : t("newTitle")}
            </CardTitle>
            <CardDescription>{t("editorDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField id="j-title" label={t("titleLabel")}>
                <Input
                  id="j-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </FormField>

              <FormField id="j-content" label={t("contentLabel")}>
                <Textarea
                  id="j-content"
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </FormField>

              <FormField id="j-mood-link" label={t("moodLinkLabel")}>
                <select
                  id="j-mood-link"
                  value={moodEntryId}
                  onChange={(e) => setMoodEntryId(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-[#090d12]"
                >
                  <option value="">{t("moodLinkNone")}</option>
                  {moods.map((m) => (
                    <option key={m.id} value={m.id}>
                      {`${new Date(m.recordedAt).toLocaleDateString()} — ${m.moodScore}/5`}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="j-tags" label={t("tagsLabel")}>
                <Input
                  id="j-tags"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="evening, rest"
                />
              </FormField>

              <div className="flex gap-2">
                <Button type="submit" className="grow" disabled={saving}>
                  {saving
                    ? t("saving")
                    : editingId
                      ? t("updateButton")
                      : t("saveButton")}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    {t("cancelEdit")}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <FormField id="j-search" label={t("searchLabel")}>
            <Input
              id="j-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
            />
          </FormField>

          {filteredJournals.length === 0 ? (
            <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
          ) : (
            <div className="space-y-4">
              {filteredJournals.map((entry) => {
                const linkedMood = moods.find(
                  (m) => m.id === entry.moodEntryId
                );
                return (
                  <Card key={entry.id} className="border-stone-200 bg-white">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg font-semibold text-[#090d12]">
                            {entry.title}
                          </CardTitle>
                          <p className="mt-1 text-xs text-[#4d5e68]">
                            {new Date(entry.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-label={t("editEntry")}
                            onClick={() => startEdit(entry)}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-label={t("deleteEntry")}
                            onClick={() => deleteJournal(entry.id)}
                          >
                            <Trash2
                              className="h-4 w-4 text-rose-700"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm leading-relaxed whitespace-pre-line text-[#253342]">
                        {entry.content}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {linkedMood && (
                          <Badge variant="success">
                            {t("linkedMoodBadge", {
                              score: linkedMood.moodScore,
                            })}
                          </Badge>
                        )}
                        {entry.tags.map((tag) => (
                          <Badge key={tag} variant="neutral">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
