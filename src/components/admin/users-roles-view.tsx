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
import { EmptyState } from "@/components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import type { AdminUserRecord } from "@/modules/admin";
import { ROLES, type PermissionKey, type RoleKey } from "@/modules/rbac";

export function UsersRolesView() {
  const { pushToast } = useToast();
  const [users, setUsers] = React.useState<AdminUserRecord[]>([]);
  const [rolePermissions, setRolePermissions] = React.useState<
    Record<string, readonly PermissionKey[]>
  >({});
  const [selectedUserId, setSelectedUserId] = React.useState("");
  const [nextRole, setNextRole] = React.useState<RoleKey>("adult_user");
  const [nextStatus, setNextStatus] = React.useState<
    "active" | "suspended" | "deleted"
  >("active");
  const [reason, setReason] = React.useState("");
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const loadUsers = React.useCallback(async () => {
    const res = await fetch("/api/admin/users");
    const json = await res.json();
    if (!res.ok) {
      setErrorBanner(json.message ?? "Unable to load users.");
      return;
    }
    setUsers(json.users ?? []);
    setRolePermissions(json.rolePermissions ?? {});
    if (json.users?.length > 0 && !selectedUserId) {
      setSelectedUserId(json.users[0].id);
    }
  }, [selectedUserId]);

  React.useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setErrorBanner(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: selectedUserId,
          primaryRole: nextRole,
          accountStatus: nextStatus,
          reason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorBanner(json.message ?? "Action blocked.");
        return;
      }
      pushToast({ title: "User role and status updated.", tone: "success" });
      setReason("");
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Permission: admin.users.manage</Badge>
        <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
          Users, Roles & Permission Matrix
        </h1>
        <p className="mt-1 text-sm text-[#253342]">
          Manage account status and role assignments cleanly. Self-modification
          and non-super-admin privilege escalation are blocked server-side and
          logged.
        </p>
      </div>

      {errorBanner && (
        <Alert variant="crisis">
          <AlertTitle>Security / Validation Notice</AlertTitle>
          <AlertDescription className="text-xs">{errorBanner}</AlertDescription>
        </Alert>
      )}

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Directory ({users.length})
          </CardTitle>
          <CardDescription>
            Operational profile records only—zero personal wellness entries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <EmptyState
              title="No user records loaded"
              description="Verified 18+ profiles will populate here once registered."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Primary Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>18+ Verified</TableHead>
                  <TableHead>Locale</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="font-medium text-[#090d12]">
                        {u.displayName}
                      </div>
                      <div className="font-mono text-xs text-[#4d5e68]">
                        {u.id}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">{u.primaryRole}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          u.accountStatus === "active" ? "success" : "warning"
                        }
                      >
                        {u.accountStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>{u.is18PlusVerified ? "Yes" : "No"}</TableCell>
                    <TableCell>{u.preferredLocale}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Update Role / Status</CardTitle>
          <CardDescription>
            Requires super_admin to assign or revoke admin or super_admin roles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleUpdateUser}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div>
              <Label htmlFor="target-user-id">Target User UUID</Label>
              <Input
                id="target-user-id"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                placeholder="UUID of user profile"
                required
              />
            </div>

            <div>
              <Label htmlFor="next-role">Role</Label>
              <select
                id="next-role"
                value={nextRole}
                onChange={(e) => setNextRole(e.target.value as RoleKey)}
                className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-[#16232b]"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="next-status">Account Status</Label>
              <select
                id="next-status"
                value={nextStatus}
                onChange={(e) =>
                  setNextStatus(
                    e.target.value as "active" | "suspended" | "deleted"
                  )
                }
                className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-[#16232b]"
              >
                <option value="active">active</option>
                <option value="suspended">suspended</option>
                <option value="deleted">deleted</option>
              </select>
            </div>

            <div>
              <Label htmlFor="role-reason">Audit Reason</Label>
              <Input
                id="role-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ticket reference or verification reason"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={saving || reason.trim().length < 4}
              >
                {saving ? "Applying..." : "Apply Role / Status Change"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Server RBAC Permission Matrix
          </CardTitle>
          <CardDescription>
            Canonical role grants enforced by backend APIs and Postgres RLS.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            {Object.entries(rolePermissions).map(([roleKey, perms]) => (
              <div
                key={roleKey}
                className="rounded-xl border border-stone-200 bg-[#f8fafc] p-3"
              >
                <div className="text-xs font-semibold text-[#090d12]">
                  {roleKey}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {perms.map((p) => (
                    <span
                      key={p}
                      className="rounded-md border border-stone-200 bg-white px-2 py-0.5 font-mono text-[11px] text-[#253342]"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
