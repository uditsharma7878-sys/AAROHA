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
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type { AdminAnnouncement } from "@/modules/admin";

export function NotificationsView() {
  const { pushToast } = useToast();
  const [announcements, setAnnouncements] = React.useState<AdminAnnouncement[]>(
    []
  );
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [severity, setSeverity] =
    React.useState<AdminAnnouncement["severity"]>("info");
  const [targetArea, setTargetArea] =
    React.useState<AdminAnnouncement["targetArea"]>("all");
  const [active, setActive] = React.useState(true);

  const loadAll = React.useCallback(async () => {
    const res = await fetch("/api/admin/notifications");
    const json = await res.json();
    if (res.ok) setAnnouncements(json.announcements ?? []);
  }, []);

  React.useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, severity, targetArea, active }),
    });
    if (res.ok) {
      pushToast({ title: "Platform announcement saved.", tone: "success" });
      setTitle("");
      setBody("");
      await loadAll();
    }
  };

  const handleToggle = async (item: AdminAnnouncement) => {
    const res = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, active: !item.active }),
    });
    if (res.ok) {
      pushToast({
        title: item.active
          ? "Announcement archived."
          : "Announcement activated.",
        tone: "success",
      });
      await loadAll();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Permission: admin.cms.manage</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Announcements & Notification Management
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Publish calm service advisories, maintenance windows, or safety
          updates scoped by portal area.
        </p>
      </div>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">New Announcement</CardTitle>
          <CardDescription>
            Every publication writes a sanitized audit log entry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ann-title">Title</Label>
              <Input
                id="ann-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="ann-severity">Severity</Label>
                <select
                  id="ann-severity"
                  value={severity}
                  onChange={(e) =>
                    setSeverity(e.target.value as AdminAnnouncement["severity"])
                  }
                  className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-2.5 text-sm"
                >
                  <option value="info">info</option>
                  <option value="advisory">advisory</option>
                  <option value="maintenance">maintenance</option>
                </select>
              </div>
              <div>
                <Label htmlFor="ann-area">Portal Area</Label>
                <select
                  id="ann-area"
                  value={targetArea}
                  onChange={(e) =>
                    setTargetArea(
                      e.target.value as AdminAnnouncement["targetArea"]
                    )
                  }
                  className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-2.5 text-sm"
                >
                  <option value="all">all</option>
                  <option value="public">public</option>
                  <option value="app">app</option>
                  <option value="internship">internship</option>
                  <option value="professional">professional</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="ann-body">Message</Label>
              <Textarea
                id="ann-body"
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>
            <div className="flex items-center justify-between sm:col-span-2">
              <label className="flex items-center gap-2 text-xs text-[#253342]">
                <Checkbox
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                <span>Active on portal banner</span>
              </label>
              <Button type="submit">Publish Notice</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Announcements ({announcements.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {announcements.length === 0 ? (
            <EmptyState
              title="No active announcements"
              description="Notices created above will display across selected AAROH portals."
            />
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#f8fafc] p-3.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#090d12]">
                        {a.title}
                      </span>
                      <Badge variant="neutral">{a.severity}</Badge>
                      <Badge variant="neutral">{a.targetArea}</Badge>
                      <Badge variant={a.active ? "success" : "warning"}>
                        {a.active ? "Active" : "Archived"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#4d5e68]">{a.body}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggle(a)}
                  >
                    {a.active ? "Archive" : "Activate"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
