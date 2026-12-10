"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox, Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { AdminCmsResource } from "@/modules/admin";

export function CmsView() {
  const { pushToast } = useToast();
  const [resources, setResources] = React.useState<AdminCmsResource[]>([]);
  const [slug, setSlug] = React.useState("");
  const [locale, setLocale] = React.useState<"en" | "hi" | "mr">("en");
  const [category, setCategory] = React.useState<
    "stress" | "sleep" | "mindfulness" | "boundaries" | "study"
  >("stress");
  const [durationMinutes, setDurationMinutes] = React.useState(5);
  const [title, setTitle] = React.useState("");
  const [summary, setSummary] = React.useState("");
  const [body, setBody] = React.useState("");
  const [published, setPublished] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const loadCms = React.useCallback(async () => {
    const res = await fetch("/api/admin/cms");
    const json = await res.json();
    if (res.ok) setResources(json.resources ?? []);
  }, []);

  React.useEffect(() => {
    loadCms();
  }, [loadCms]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          locale,
          category,
          durationMinutes: Number(durationMinutes),
          title,
          summary,
          body,
          published,
        }),
      });
      if (res.ok) {
        pushToast({ title: "CMS wellness guide saved.", tone: "success" });
        setSlug("");
        setTitle("");
        setSummary("");
        setBody("");
        await loadCms();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item: AdminCmsResource) => {
    const res = await fetch("/api/admin/cms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, published: !item.published }),
    });
    if (res.ok) {
      pushToast({
        title: item.published ? "Moved guide to draft." : "Published guide.",
        tone: "success",
      });
      await loadCms();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Permission: admin.cms.manage</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Multilingual Content & Resource CMS
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Manage non-clinical psychoeducation and grounding guides published in{" "}
          <code>/app/resources</code> across English, Hindi, and Marathi.
        </p>
      </div>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Add CMS Guide</CardTitle>
          <CardDescription>
            Slugs must be lowercase alphanumeric with hyphens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="cms-slug">Slug</Label>
              <Input
                id="cms-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="morning-breath-reset"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label htmlFor="cms-locale">Locale</Label>
                <select
                  id="cms-locale"
                  value={locale}
                  onChange={(e) =>
                    setLocale(e.target.value as "en" | "hi" | "mr")
                  }
                  className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-2.5 text-sm"
                >
                  <option value="en">en</option>
                  <option value="hi">hi</option>
                  <option value="mr">mr</option>
                </select>
              </div>
              <div>
                <Label htmlFor="cms-cat">Category</Label>
                <select
                  id="cms-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as
                        | "stress"
                        | "sleep"
                        | "mindfulness"
                        | "boundaries"
                        | "study"
                    )
                  }
                  className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-2 text-sm"
                >
                  <option value="stress">stress</option>
                  <option value="sleep">sleep</option>
                  <option value="mindfulness">mindfulness</option>
                  <option value="boundaries">boundaries</option>
                  <option value="study">study</option>
                </select>
              </div>
              <div>
                <Label htmlFor="cms-dur">Mins</Label>
                <Input
                  id="cms-dur"
                  type="number"
                  min={1}
                  max={60}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cms-title">Title</Label>
              <Input
                id="cms-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="cms-summary">Summary</Label>
              <Input
                id="cms-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                required
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="cms-body">Guide Body</Label>
              <Textarea
                id="cms-body"
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center justify-between sm:col-span-2">
              <label className="flex items-center gap-2 text-xs text-[#253342]">
                <Checkbox
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                />
                <span>Publish immediately</span>
              </label>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Create CMS Resource"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Catalog ({resources.length} entries)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {resources.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#f8fafc] p-3.5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#090d12]">
                    {item.title}
                  </span>
                  <Badge variant="neutral">{item.locale}</Badge>
                  <Badge variant="neutral">{item.category}</Badge>
                  <Badge variant={item.published ? "success" : "warning"}>
                    {item.published ? "Published" : "Draft"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#4d5e68]">{item.summary}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleTogglePublished(item)}
              >
                {item.published ? "Unpublish" : "Publish"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
