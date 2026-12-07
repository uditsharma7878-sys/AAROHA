import type { PermissionKey } from "@/modules/rbac";

export const ADMIN_MODULE = {
  id: "admin",
  basePath: "/admin",
  requiredPermission: "admin.access" as PermissionKey,
  features: [
    "metrics",
    "users-roles",
    "reviews",
    "cms",
    "moderation",
    "notifications",
    "feature-flags",
    "audit-logs",
    "settings",
  ],
} as const;
