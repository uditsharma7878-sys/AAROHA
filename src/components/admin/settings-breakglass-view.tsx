"use client";

import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type {
  AdminPlatformSetting,
  BreakGlassEventRecord,
  BreakGlassScope,
} from "@/modules/admin";

export function SettingsBreakGlassView({
  canInvokeBreakGlass,
}: {
  canInvokeBreakGlass: boolean;
}) {
  const { pushToast } = useToast();
  const [settings, setSettings] = React.useState<AdminPlatformSetting[]>([]);
  const [events, setEvents] = React.useState<BreakGlassEventRecord[]>([]);
  const [scope, setScope] = React.useState<BreakGlassScope>(
    "imminent_life_safety"
  );
  const [referenceTicket, setReferenceTicket] = React.useState("");
  const [targetUserId, setTargetUserId] = React.useState("");
  const [durationMinutes, setDurationMinutes] = React.useState(60);
  const [justification, setJustification] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const loadAll = React.useCallback(async () => {
    const [setRes, bgRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/break-glass"),
    ]);
    if (setRes.ok) {
      const json = await setRes.json();
      setSettings(json.settings ?? []);
    }
    if (bgRes.ok) {
      const json = await bgRes.json();
      setEvents(json.events ?? []);
    }
  }, []);

  React.useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleSetting = async (setting: AdminPlatformSetting) => {
    if (typeof setting.valueJson.enabled !== "boolean") return;
    setErrorMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: setting.key,
        valueJson: { enabled: !setting.valueJson.enabled },
        reason: "Admin settings console update",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.message ?? "Unable to update setting.");
      return;
    }
    pushToast({ title: `Setting ${setting.key} updated.`, tone: "success" });
    await loadAll();
  };

  const handleInvokeBreakGlass = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/break-glass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope,
          referenceTicket,
          targetUserId: targetUserId.trim() || null,
          durationMinutes: Number(durationMinutes),
          justification,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message ?? "Break-glass invocation blocked.");
        return;
      }
      pushToast({
        title: "Break-glass safeguarding event recorded permanently.",
        tone: "warning",
      });
      setReferenceTicket("");
      setTargetUserId("");
      setJustification("");
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">
          Platform Settings & Break-Glass Safeguarding
        </Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Operational Settings & Logged Break-Glass Procedure
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Operational defaults plus exceptional safeguarding escalation.
          Break-glass requests require super-admin authority, a reference
          ticket, and written legal/safety justification.
        </p>
      </div>

      {errorMsg && (
        <Alert variant="crisis">
          <AlertTitle>Governance Enforcement</AlertTitle>
          <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Platform Guardrail Settings
          </CardTitle>
          <CardDescription>
            Mutations require <code>super_admin</code> (
            <code>admin.flags.manage</code>). Crisis banner remains locked ON.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {settings.map((s) => (
            <div
              key={s.key}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#f8fafc] p-3.5"
            >
              <div>
                <div className="font-mono text-xs font-semibold text-[#090d12]">
                  {s.key}
                </div>
                <p className="text-xs text-[#4d5e68]">{s.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="neutral">{JSON.stringify(s.valueJson)}</Badge>
                {typeof s.valueJson.enabled === "boolean" &&
                  s.key !== "crisis_banner_enforced" &&
                  canInvokeBreakGlass && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleSetting(s)}
                    >
                      Toggle
                    </Button>
                  )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-rose-200 bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base text-rose-950">
              Logged Break-Glass Safeguarding Flow
            </CardTitle>
            <Badge variant={canInvokeBreakGlass ? "warning" : "neutral"}>
              {canInvokeBreakGlass
                ? "super_admin: admin.break_glass.invoke active"
                : "Read-only for standard admin"}
            </Badge>
          </div>
          <CardDescription>
            Strictly for imminent life-safety escalation or binding legal/court
            orders. Dual-logged in <code>break_glass_events</code> and{" "}
            <code>audit_logs</code>; never opens general browsing of journals or
            chats.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!canInvokeBreakGlass ? (
            <Alert variant="info">
              <AlertTitle>Restricted to Super Admin</AlertTitle>
              <AlertDescription className="text-xs">
                Standard admins cannot invoke break-glass procedures. You may
                review append-only safeguarding metadata below.
              </AlertDescription>
            </Alert>
          ) : (
            <form
              onSubmit={handleInvokeBreakGlass}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div>
                <Label htmlFor="bg-scope">Safeguarding Scope</Label>
                <select
                  id="bg-scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as BreakGlassScope)}
                  className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"
                >
                  <option value="imminent_life_safety">
                    imminent_life_safety
                  </option>
                  <option value="legal_court_order">legal_court_order</option>
                  <option value="regulatory_mandate">regulatory_mandate</option>
                </select>
              </div>
              <div>
                <Label htmlFor="bg-ticket">Incident / Legal Ticket Ref</Label>
                <Input
                  id="bg-ticket"
                  value={referenceTicket}
                  onChange={(e) => setReferenceTicket(e.target.value)}
                  placeholder="SAFE-2026-001 or Court Order Ref"
                  required
                />
              </div>
              <div>
                <Label htmlFor="bg-target">Target User UUID (Optional)</Label>
                <Input
                  id="bg-target"
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  placeholder="UUID if scoped to one account"
                />
              </div>
              <div>
                <Label htmlFor="bg-duration">Time Bound (Minutes)</Label>
                <Input
                  id="bg-duration"
                  type="number"
                  min={15}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="bg-just">
                  Mandatory Justification (Min 20 characters)
                </Label>
                <Textarea
                  id="bg-just"
                  rows={3}
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Document exact safeguarding escalation grounds or legal mandate without quoting private user text..."
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={submitting || justification.trim().length < 20}
                >
                  {submitting
                    ? "Logging Break-Glass..."
                    : "Record Safeguarding Break-Glass Event"}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 space-y-3 border-t border-stone-200 pt-5">
            <h2 className="text-sm font-semibold text-[#090d12]">
              Append-Only Break-Glass Ledger ({events.length})
            </h2>
            {events.length === 0 ? (
              <EmptyState
                title="Zero break-glass events recorded"
                description="No exceptional safeguarding overrides have been invoked."
              />
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5 text-xs text-[#090d12]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold">
                      {ev.referenceTicket} · {ev.scope}
                    </span>
                    <span className="text-[#4d5e68]">
                      Expires: {new Date(ev.expiresAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[#253342]">{ev.justification}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
