import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApiAccess } from "@/lib/supabase/admin-auth";
import {
  evaluateRoleMutationGuard,
  getLocalAdminStore,
  type AdminUserRecord,
} from "@/modules/admin";
import { recordAdminAudit } from "@/modules/admin/audit-writer";
import { ROLES, ROLE_PERMISSIONS, type RoleKey } from "@/modules/rbac";

const updateUserSchema = z.object({
  targetUserId: z.string().uuid(),
  primaryRole: z.enum(ROLES),
  accountStatus: z.enum(["active", "suspended", "deleted"]),
  reason: z.string().trim().min(4).max(300),
});

export async function GET(request: Request) {
  const guard = await requireAdminApiAccess("admin.users.manage", request);
  if (!guard.ok) return guard.response;

  const { actor } = guard;
  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      users: store.users,
      rolePermissions: ROLE_PERMISSIONS,
    });
  }

  const [{ data: profiles, error }, { data: roleRows }] = await Promise.all([
    actor.supabase
      .from("profiles")
      .select(
        "id, display_name, preferred_locale, primary_role_key, account_status, is_18_plus_verified, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    actor.supabase.from("user_roles").select("user_id, roles ( key )"),
  ]);

  if (error) {
    return NextResponse.json(
      { ok: false, code: "DB_ERROR", message: error.message },
      { status: 500 }
    );
  }

  const rolesByUser = new Map<string, Set<RoleKey>>();
  for (const row of roleRows ?? []) {
    const uid = (row as { user_id: string }).user_id;
    const joined = (
      row as { roles?: { key?: string } | { key?: string }[] | null }
    ).roles;
    const roleKey = Array.isArray(joined) ? joined[0]?.key : joined?.key;
    if (roleKey && (ROLES as readonly string[]).includes(roleKey)) {
      if (!rolesByUser.has(uid)) rolesByUser.set(uid, new Set());
      rolesByUser.get(uid)!.add(roleKey as RoleKey);
    }
  }

  const users: AdminUserRecord[] = (profiles ?? []).map((p) => {
    const primary = p.primary_role_key as RoleKey;
    const assigned = rolesByUser.get(p.id) ?? new Set<RoleKey>([primary]);
    return {
      id: p.id,
      displayName: p.display_name,
      preferredLocale: p.preferred_locale,
      primaryRole: primary,
      roles: [...assigned],
      accountStatus: p.account_status,
      is18PlusVerified: p.is_18_plus_verified,
      createdAt: p.created_at,
    };
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    users,
    rolePermissions: ROLE_PERMISSIONS,
  });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiAccess("admin.users.manage", request);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          "Valid targetUserId, primaryRole, accountStatus, and reason required.",
      },
      { status: 400 }
    );
  }

  const { actor } = guard;
  const { targetUserId, primaryRole, accountStatus, reason } = parsed.data;

  if (actor.mode === "local_preview" || !actor.supabase) {
    const store = getLocalAdminStore();
    const target = store.users.find((u) => u.id === targetUserId);
    const currentRoles = target?.roles ?? ["adult_user"];

    const mutationCheck = evaluateRoleMutationGuard({
      actorUserId: actor.userId,
      actorRoles: actor.roles,
      targetUserId,
      targetCurrentRoles: currentRoles,
      nextRole: primaryRole,
    });

    if (!mutationCheck.allowed) {
      await recordAdminAudit(actor, {
        action: "admin.privilege_escalation.blocked",
        resourceType: "user_roles",
        resourceId: targetUserId,
        reason,
        metadata: {
          code: mutationCheck.code,
          attemptedRole: primaryRole,
        },
      });
      return NextResponse.json(
        { ok: false, code: mutationCheck.code, message: mutationCheck.message },
        { status: mutationCheck.status }
      );
    }

    if (!target) {
      return NextResponse.json(
        { ok: false, code: "NOT_FOUND", message: "User record not found." },
        { status: 404 }
      );
    }

    target.primaryRole = primaryRole;
    target.roles = [primaryRole];
    target.accountStatus = accountStatus;

    await recordAdminAudit(actor, {
      action: "admin.user.updated",
      resourceType: "profiles",
      resourceId: targetUserId,
      reason,
      metadata: { primaryRole, accountStatus },
    });

    return NextResponse.json({ ok: true, mode: "local_preview", user: target });
  }

  const [
    { data: targetProfile },
    { data: targetRoleRows },
    { data: nextRoleRow },
  ] = await Promise.all([
    actor.supabase
      .from("profiles")
      .select("id, primary_role_key, account_status")
      .eq("id", targetUserId)
      .maybeSingle(),
    actor.supabase
      .from("user_roles")
      .select("role_id, roles ( key )")
      .eq("user_id", targetUserId),
    actor.supabase
      .from("roles")
      .select("id, key")
      .eq("key", primaryRole)
      .maybeSingle(),
  ]);

  if (!targetProfile || !nextRoleRow) {
    return NextResponse.json(
      {
        ok: false,
        code: "NOT_FOUND",
        message: "Target profile or role not found.",
      },
      { status: 404 }
    );
  }

  const currentRoles: RoleKey[] = [targetProfile.primary_role_key as RoleKey];
  for (const row of targetRoleRows ?? []) {
    const joined = (
      row as { roles?: { key?: string } | { key?: string }[] | null }
    ).roles;
    const key = Array.isArray(joined) ? joined[0]?.key : joined?.key;
    if (key && (ROLES as readonly string[]).includes(key)) {
      currentRoles.push(key as RoleKey);
    }
  }

  const mutationCheck = evaluateRoleMutationGuard({
    actorUserId: actor.userId,
    actorRoles: actor.roles,
    targetUserId,
    targetCurrentRoles: currentRoles,
    nextRole: primaryRole,
  });

  if (!mutationCheck.allowed) {
    await recordAdminAudit(actor, {
      action: "admin.privilege_escalation.blocked",
      resourceType: "user_roles",
      resourceId: targetUserId,
      reason,
      metadata: {
        code: mutationCheck.code,
        attemptedRole: primaryRole,
      },
    });
    return NextResponse.json(
      { ok: false, code: mutationCheck.code, message: mutationCheck.message },
      { status: mutationCheck.status }
    );
  }

  const { error: updateErr } = await actor.supabase
    .from("profiles")
    .update({
      primary_role_key: primaryRole,
      account_status: accountStatus,
    })
    .eq("id", targetUserId);

  if (updateErr) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN", message: updateErr.message },
      { status: 403 }
    );
  }

  await actor.supabase.from("user_roles").delete().eq("user_id", targetUserId);
  await actor.supabase.from("user_roles").insert({
    user_id: targetUserId,
    role_id: nextRoleRow.id,
    assigned_by: actor.userId,
  });

  await recordAdminAudit(actor, {
    action: "admin.user.updated",
    resourceType: "profiles",
    resourceId: targetUserId,
    reason,
    metadata: { primaryRole, accountStatus },
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    updated: { targetUserId, primaryRole, accountStatus },
  });
}
