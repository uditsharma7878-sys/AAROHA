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
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type { AdminModerationItem } from "@/modules/admin";

export function ModerationView() {
  const { pushToast } = useToast();
  const [items, setItems] = React.useState<AdminModerationItem[]>([]);
  const [targetType, setTargetType] =
    React.useState<AdminModerationItem["targetType"]>("safety_report");
  const [targetId, setTargetId] = React.useState("");
  const [reasonCategory, setReasonCategory] =
    React.useState<AdminModerationItem["reasonCategory"]>("self_harm_signal");
  const [summary, setSummary] = React.useState("");
  const [notes, setNotes] = React.useState<Record<string, string>>({});

  const loadQueue = React.useCallback(async () => {
    const res = await fetch("/api/admin/moderation");
    const json = await res.json();
    if (res.ok) setItems(json.items ?? []);
  }, []);

  React.useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleLogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, targetId, reasonCategory, summary }),
    });
    if (res.ok) {
      pushToast({ title: "Moderation report logged.", tone: "success" });
      setTargetId("");
      setSummary("");
      await loadQueue();
    }
  };

  const handleResolve = async (
    id: string,
    status: AdminModerationItem["status"]
  ) => {
    const resolutionNote = (notes[id] ?? "").trim() || `Marked ${status}`;
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, resolutionNote }),
    });
    if (res.ok) {
      pushToast({ title: `Item marked ${status}.`, tone: "success" });
      await loadQueue();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Permission: admin.moderation.manage</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Community & Safety Moderation Queue
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Review flagged community interactions and safety reports. Private
          journals and AI companion transcripts never appear in moderation
          feeds.
        </p>
      </div>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Log Sanitized Moderation Item
          </CardTitle>
          <CardDescription>
            Record a public/community reference without including personal
            journal text.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogItem} className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="mod-type">Target Type</Label>
              <select
                id="mod-type"
                value={targetType}
                onChange={(e) =>
                  setTargetType(
                    e.target.value as AdminModerationItem["targetType"]
                  )
                }
                className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"
              >
                <option value="community_post">community_post</option>
                <option value="comment">comment</option>
                <option value="resource_feedback">resource_feedback</option>
                <option value="safety_report">safety_report</option>
              </select>
            </div>
            <div>
              <Label htmlFor="mod-cat">Category</Label>
              <select
                id="mod-cat"
                value={reasonCategory}
                onChange={(e) =>
                  setReasonCategory(
                    e.target.value as AdminModerationItem["reasonCategory"]
                  )
                }
                className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"
              >
                <option value="self_harm_signal">self_harm_signal</option>
                <option value="harassment">harassment</option>
                <option value="misinformation">misinformation</option>
                <option value="spam">spam</option>
                <option value="other">other</option>
              </select>
            </div>
            <div>
              <Label htmlFor="mod-target">Reference ID</Label>
              <Input
                id="mod-target"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                placeholder="post-ref-001"
                required
              />
            </div>
            <div>
              <Label htmlFor="mod-summary">Summary</Label>
              <Input
                id="mod-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short sanitized reason"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Log Report</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Queue ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <EmptyState
              title="No moderation items"
              description="Reported community items and safety flags will appear here cleanly."
            />
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-stone-200 bg-[#f8fafc] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[#090d12]">
                      {item.targetType} · {item.targetId}
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="warning">{item.reasonCategory}</Badge>
                      <Badge variant="neutral">{item.status}</Badge>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-[#253342]">
                    {item.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    <Input
                      value={notes[item.id] ?? item.resolutionNote}
                      onChange={(e) =>
                        setNotes((p) => ({ ...p, [item.id]: e.target.value }))
                      }
                      placeholder="Resolution / escalation audit note"
                      className="max-w-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleResolve(item.id, "under_review")}
                    >
                      Under Review
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleResolve(item.id, "resolved")}
                    >
                      Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleResolve(item.id, "dismissed")}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
