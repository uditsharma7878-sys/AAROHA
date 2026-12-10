import {
  hasPermission,
  type PermissionKey,
  type RoleKey,
} from "@/modules/rbac";
import type { AccountStatus } from "@/modules/auth/session";

export type AdminAuthzFailureCode =
  | "UNAUTHENTICATED"
  | "ACCOUNT_INACTIVE"
  | "FORBIDDEN"
  | "SELF_MODIFICATION_FORBIDDEN"
  | "PRIVILEGE_ESCALATION_FORBIDDEN";

export interface AdminAuthzDecision {
  allowed: boolean;
  status: 200 | 401 | 403;
  code: "OK" | AdminAuthzFailureCode;
  message: string;
}

const PRIVILEGED_ADMIN_ROLES: ReadonlySet<RoleKey> = new Set([
  "admin",
  "super_admin",
]);

/**
 * Pure server-side authorization evaluator verifying authentication,
 * active account status, and permission grant for an admin route/action.
 */
export function evaluateAdminAuthorization(params: {
  authenticated: boolean;
  accountStatus: AccountStatus | null;
  roles: readonly RoleKey[];
  requiredPermission: PermissionKey;
}): AdminAuthzDecision {
  if (!params.authenticated) {
    return {
      allowed: false,
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication required for administrative operations.",
    };
  }

  if (params.accountStatus !== "active") {
    return {
      allowed: false,
      status: 403,
      code: "ACCOUNT_INACTIVE",
      message:
        "Suspended or deleted accounts cannot access administrative portals.",
    };
  }

  if (!hasPermission(params.roles, params.requiredPermission)) {
    return {
      allowed: false,
      status: 403,
      code: "FORBIDDEN",
      message: `Missing required permission: ${params.requiredPermission}`,
    };
  }

  return {
    allowed: true,
    status: 200,
    code: "OK",
    message: "Authorized",
  };
}

/**
 * Enforces anti-privilege-escalation rules before changing user roles or status:
 * - Actor must hold `admin.users.manage`.
 * - Actor cannot modify their own roles or suspend themselves.
 * - Granting/revoking `admin` or `super_admin` (or modifying existing admins)
 *   is restricted exclusively to actors holding `admin.flags.manage` (`super_admin`).
 */
export function evaluateRoleMutationGuard(params: {
  actorUserId: string;
  actorRoles: readonly RoleKey[];
  targetUserId: string;
  targetCurrentRoles: readonly RoleKey[];
  nextRole: RoleKey;
}): AdminAuthzDecision {
  if (!hasPermission(params.actorRoles, "admin.users.manage")) {
    return {
      allowed: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Missing required permission: admin.users.manage",
    };
  }

  if (params.actorUserId === params.targetUserId) {
    return {
      allowed: false,
      status: 403,
      code: "SELF_MODIFICATION_FORBIDDEN",
      message:
        "Administrators cannot escalate or alter their own assigned roles.",
    };
  }

  const involvesPrivilegedRole =
    PRIVILEGED_ADMIN_ROLES.has(params.nextRole) ||
    params.targetCurrentRoles.some((r) => PRIVILEGED_ADMIN_ROLES.has(r));

  if (
    involvesPrivilegedRole &&
    !hasPermission(params.actorRoles, "admin.flags.manage")
  ) {
    return {
      allowed: false,
      status: 403,
      code: "PRIVILEGE_ESCALATION_FORBIDDEN",
      message:
        "Only super_admin can assign, revoke, or modify admin/super_admin roles.",
    };
  }

  return {
    allowed: true,
    status: 200,
    code: "OK",
    message: "Role mutation permitted",
  };
}
