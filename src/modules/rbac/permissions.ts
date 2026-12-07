import type { PermissionKey, RoleKey } from "./roles";

/**
 * Canonical role-to-permission matrix.
 * Sensitive wellness permissions (journal, mood, assessment, AI memory) are
 * strictly scoped to end-user personal access and withheld from admins,
 * students, and interns.
 */
export const ROLE_PERMISSIONS: Readonly<
  Record<RoleKey, readonly PermissionKey[]>
> = {
  guest: ["public.read"],
  adult_user: [
    "public.read",
    "wellness.access",
    "journal.own.rw",
    "mood.own.rw",
    "assessment.own.rw",
    "ai.companion.use",
    "ai.memory.own.rw",
    "internship.apply",
    "professional.apply",
  ],
  internship_applicant: [
    "public.read",
    "wellness.access",
    "journal.own.rw",
    "mood.own.rw",
    "assessment.own.rw",
    "ai.companion.use",
    "ai.memory.own.rw",
    "internship.apply",
    "internship.access",
  ],
  psychology_student: [
    "public.read",
    "wellness.access",
    "journal.own.rw",
    "mood.own.rw",
    "assessment.own.rw",
    "ai.companion.use",
    "ai.memory.own.rw",
    "internship.apply",
    "internship.access",
    "internship.learn",
  ],
  verified_psychologist: [
    "public.read",
    "wellness.access",
    "journal.own.rw",
    "mood.own.rw",
    "assessment.own.rw",
    "ai.companion.use",
    "ai.memory.own.rw",
    "professional.apply",
    "professional.access",
  ],
  admin: [
    "public.read",
    "admin.access",
    "admin.users.manage",
    "admin.reviews.decide",
    "admin.cms.manage",
    "admin.moderation.manage",
    "admin.audit.read",
  ],
  super_admin: [
    "public.read",
    "admin.access",
    "admin.users.manage",
    "admin.reviews.decide",
    "admin.cms.manage",
    "admin.moderation.manage",
    "admin.flags.manage",
    "admin.audit.read",
    "admin.break_glass.invoke",
  ],
};

export class ForbiddenError extends Error {
  readonly requiredPermission: PermissionKey;

  constructor(permission: PermissionKey, message?: string) {
    super(message ?? `Missing required permission: ${permission}`);
    this.name = "ForbiddenError";
    this.requiredPermission = permission;
  }
}

/**
 * Resolves the deduplicated permission set for one or more assigned roles.
 */
export function getPermissionsForRoles(
  roles: readonly RoleKey[]
): Set<PermissionKey> {
  const granted = new Set<PermissionKey>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role]) {
      granted.add(permission);
    }
  }
  return granted;
}

/**
 * Checks whether a set of roles grants a specific permission.
 */
export function hasPermission(
  roles: readonly RoleKey[],
  permission: PermissionKey
): boolean {
  return getPermissionsForRoles(roles).has(permission);
}

/**
 * Throws ForbiddenError unless at least one assigned role grants the permission.
 */
export function assertPermission(
  roles: readonly RoleKey[],
  permission: PermissionKey
): void {
  if (!hasPermission(roles, permission)) {
    throw new ForbiddenError(permission);
  }
}
