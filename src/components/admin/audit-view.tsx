"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminAuditEntry } from "@/modules/admin";

export function AuditView() {
  const [logs, setLogs] = React.useState<AdminAuditEntry[]>([]);
  const [actionFilter, setActionFilter] = React.useState("");

  React.useEffect(() => {
    const controller = new AbortController();
    const qs = actionFilter.trim()
      ? `?action=${encodeURIComponent(actionFilter.trim())}`
      : "";
    fetch(`/api/admin/audit${qs}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { logs: [] }))
      .then((json) => setLogs(json.logs ?? []))
      .catch(() => {});
    return () => controller.abort();
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">
          Permission: admin.audit.read · Append-Only
        </Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Sanitized Audit Log Viewer
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Immutable operational ledger. Journal text, chat messages, secrets,
          and clinical fields are automatically redacted before persistence.
        </p>
      </div>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Filter Events</CardTitle>
          <CardDescription>
            Search by action prefix (e.g., break_glass, privilege_escalation,
            cms)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor="audit-filter" className="sr-only">
            Filter by action
          </Label>
          <Input
            id="audit-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action name..."
          />
        </CardContent>
      </Card>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Recorded Events ({logs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <EmptyState
              title="No matching audit events"
              description="Administrative actions, denied privilege checks, and break-glass logs appear here cleanly."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Sanitized Metadata</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {entry.action}
                    </TableCell>
                    <TableCell className="text-xs">
                      {entry.resourceType}
                    </TableCell>
                    <TableCell className="text-xs">
                      {entry.reason ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#4d5e68]">
                      {JSON.stringify(entry.metadata)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
