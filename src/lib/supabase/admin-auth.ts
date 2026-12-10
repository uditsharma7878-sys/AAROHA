import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  evaluateAdminAuthorization,
  appendLocalAdminAuditLog,
} from "@/modules/admin";
import { buildAuditLogRecord } from "@/modules/audit";
import { ROLES, type PermissionKey, type RoleKey } from "@/modules/rbac";
import type { AccountStatus } from "@/modules/auth/session";

export interface AdminActorContext {
  mode: "supabase" | "local_preview";
  userId: string;
  email: string;
  displayName: string;
  roles: RoleKey[];
  supabase?: SupabaseClient;
  user?: User;
}

export type AdminApiGuardResult =
  | { ok: true; actor: AdminActorContext }
  | { ok: false; response: NextResponse };

export type AdminPageGuardResult =
  | { kind: "authorized"; actor: AdminActorContext }
  | { kind: "unauthenticated" }
  | { kind: "forbidden"; reason: string; status: 403 };

function parsePreviewRole(raw: string | undefined | null): RoleKey | null {
  if (!raw) return null;
  return (ROLES as readonly string[]).includes(raw) ? (raw as RoleKey) : null;
}

async function resolveSupabaseAdminActor(supabase: SupabaseClient): Promise<{
  authenticated: boolean;
  user: User | null;
  displayName: string;
  accountStatus: AccountStatus | null;
  roles: RoleKey[];
}> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      authenticated: false,
      user: null,
      displayName: "",
      accountStatus: null,
      roles: ["guest"],
    };
  }

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, primary_role_key, account_status")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role_id, roles ( key )")
      .eq("user_id", user.id),
  ]);

  const roleSet = new Set<RoleKey>();
  if (
    profile?.primary_role_key &&
    (ROLES as readonly string[]).includes(profile.primary_role_key)
  ) {
    roleSet.add(profile.primary_role_key as RoleKey);
  }

  for (const row of roleRows ?? []) {
    const joined = (
      row as { roles?: { key?: string } | { key?: string }[] | null }
    ).roles;
    const roleKey = Array.isArray(joined) ? joined[0]?.key : joined?.key;
    if (roleKey && (ROLES as readonly string[]).includes(roleKey)) {
      roleSet.add(roleKey as RoleKey);
    }
  }

  if (roleSet.size === 0) {
    roleSet.add("adult_user");
  }

  return {
    authenticated: true,
    user,
    displayName: profile?.display_name ?? user.email?.split("@")[0] ?? "User",
    accountStatus: (profile?.account_status as AccountStatus) ?? "active",
    roles: [...roleSet],
  };
}

/**
 * Shared server-side permission guard for every /api/admin/* route handler.
 * When Supabase is configured, strictly uses verified DB roles and ignores preview headers/cookies.
 */
export async function requireAdminApiAccess(
  requiredPermission: PermissionKey,
  request?: Request
): Promise<AdminApiGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const headerRole = request?.headers.get("x-aaroh-preview-role");
    const cookieRole = cookieStore.get("aaroh_preview_role")?.value;
    const resolvedRole =
      parsePreviewRole(headerRole) ??
      parsePreviewRole(cookieRole) ??
      "super_admin";

    const authenticated = resolvedRole !== "guest";
    const decision = evaluateAdminAuthorization({
      authenticated,
      accountStatus: authenticated ? "active" : null,
      roles: [resolvedRole],
      requiredPermission,
    });

    const previewUserId = "00000000-0000-4000-8000-000000000001";
    if (!decision.allowed) {
      if (authenticated) {
        appendLocalAdminAuditLog({
          actorUserId: previewUserId,
          action: "admin.access.denied",
          resourceType: "admin_api",
          reason: decision.message,
          metadata: {
            requiredPermission,
            actorRole: resolvedRole,
          },
        });
      }
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, code: decision.code, message: decision.message },
          { status: decision.status }
        ),
      };
    }

    return {
      ok: true,
      actor: {
        mode: "local_preview",
        userId: previewUserId,
        email: "preview-admin@aaroh.local",
        displayName:
          resolvedRole === "super_admin"
            ? "Local Super Admin Preview"
            : "Local Admin Preview",
        roles: [resolvedRole],
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "UNAUTHENTICATED",
          message: "Supabase client unavailable.",
        },
        { status: 401 }
      ),
    };
  }

  const resolved = await resolveSupabaseAdminActor(supabase);
  const decision = evaluateAdminAuthorization({
    authenticated: resolved.authenticated,
    accountStatus: resolved.accountStatus,
    roles: resolved.roles,
    requiredPermission,
  });

  if (!decision.allowed) {
    if (resolved.user) {
      const deniedAudit = buildAuditLogRecord({
        actorUserId: resolved.user.id,
        action: "admin.access.denied",
        resourceType: "admin_api",
        reason: decision.message,
        metadata: { requiredPermission },
      });
      await supabase.from("audit_logs").insert({
        actor_user_id: deniedAudit.actorUserId,
        action: deniedAudit.action,
        resource_type: deniedAudit.resourceType,
        resource_id: deniedAudit.resourceId,
        reason: deniedAudit.reason,
        metadata: deniedAudit.metadata,
      });
    }
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, code: decision.code, message: decision.message },
        { status: decision.status }
      ),
    };
  }

  return {
    ok: true,
    actor: {
      mode: "supabase",
      userId: resolved.user!.id,
      email: resolved.user!.email ?? "",
      displayName: resolved.displayName,
      roles: resolved.roles,
      supabase,
      user: resolved.user!,
    },
  };
}

/**
 * Server Component / layout page guard for /admin/* routes.
 */
export async function requireAdminPageAccess(
  requiredPermission: PermissionKey
): Promise<AdminPageGuardResult> {
  const env = getEnv();
  if (!isSupabaseConfigured(env)) {
    const cookieStore = await cookies();
    const previewRole =
      parsePreviewRole(cookieStore.get("aaroh_preview_role")?.value) ??
      "super_admin";

    if (previewRole === "guest") {
      return { kind: "unauthenticated" };
    }

    const decision = evaluateAdminAuthorization({
      authenticated: true,
      accountStatus: "active",
      roles: [previewRole],
      requiredPermission,
    });

    if (!decision.allowed) {
      return {
        kind: "forbidden",
        reason: decision.message,
        status: 403,
      };
    }

    return {
      kind: "authorized",
      actor: {
        mode: "local_preview",
        userId: "00000000-0000-4000-8000-000000000001",
        email: "preview-admin@aaroh.local",
        displayName:
          previewRole === "super_admin"
            ? "Local Super Admin Preview"
            : "Local Admin Preview",
        roles: [previewRole],
      },
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { kind: "unauthenticated" };
  }

  const resolved = await resolveSupabaseAdminActor(supabase);
  const decision = evaluateAdminAuthorization({
    authenticated: resolved.authenticated,
    accountStatus: resolved.accountStatus,
    roles: resolved.roles,
    requiredPermission,
  });

  if (decision.status === 401) {
    return { kind: "unauthenticated" };
  }
  if (!decision.allowed) {
    return {
      kind: "forbidden",
      reason: decision.message,
      status: 403,
    };
  }

  return {
    kind: "authorized",
    actor: {
      mode: "supabase",
      userId: resolved.user!.id,
      email: resolved.user!.email ?? "",
      displayName: resolved.displayName,
      roles: resolved.roles,
      supabase,
      user: resolved.user!,
    },
  };
}
