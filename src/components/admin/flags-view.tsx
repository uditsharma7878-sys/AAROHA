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
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { AdminFeatureFlagRecord } from "@/modules/admin";

export function FlagsView() {
  const { pushToast } = useToast();
  const [flags, setFlags] = React.useState<AdminFeatureFlagRecord[]>([]);
  const [reason, setReason] = React.useState("");
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);

  const loadFlags = React.useCallback(async () => {
    const res = await fetch("/api/admin/flags");
    const json = await res.json();
    if (res.ok) setFlags(json.flags ?? []);
  }, []);

  React.useEffect(() => {
    loadFlags();
  }, [loadFlags]);

  const handleToggle = async (flag: AdminFeatureFlagRecord) => {
    setErrorBanner(null);
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 4) {
      setErrorBanner(
        "Enter a short governance audit reason before toggling flags."
      );
      return;
    }
    const res = await fetch("/api/admin/flags", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: flag.key,
        enabled: !flag.enabled,
        reason: trimmedReason,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorBanner(json.message ?? "Flag update blocked.");
      return;
    }
    pushToast({
      title: `Feature flag "${flag.key}" set to ${!flag.enabled}.`,
      tone: "success",
    });
    setReason("");
    await loadFlags();
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="warning">
          Super Admin Exclusive · admin.flags.manage
        </Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Platform Feature Flags
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Per AGENTS.md launch policy, <code>appointments</code>,{" "}
          <code>mentorship</code>, <code>certificates</code>, and{" "}
          <code>payments</code> stay OFF until genuine verified supply and legal
          review exist.
        </p>
      </div>

      {errorBanner && (
        <Alert variant="crisis">
          <AlertTitle>Governance Check</AlertTitle>
          <AlertDescription className="text-xs">{errorBanner}</AlertDescription>
        </Alert>
      )}

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Audit Reason Required</CardTitle>
          <CardDescription>
            Every toggle is written permanently to public.audit_logs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor="flag-reason">Change Reason</Label>
          <Input
            id="flag-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Legal counsel sign-off & 5 verified RCI clinicians onboarded"
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {flags.map((flag) => (
          <Card key={flag.key} className="border-stone-200 bg-white">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-mono text-base">
                  {flag.key}
                </CardTitle>
                <Badge variant={flag.enabled ? "success" : "warning"}>
                  {flag.enabled ? "ENABLED" : "OFF (Safe Launch Default)"}
                </Badge>
              </div>
              <CardDescription>{flag.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleToggle(flag)}
              >
                {flag.enabled ? "Disable Flag" : "Enable Flag"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
