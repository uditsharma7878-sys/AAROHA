import type { PermissionKey } from "@/modules/rbac";

export const WELLNESS_MODULE = {
  id: "wellness",
  basePath: "/app",
  requiredPermission: "wellness.access" as PermissionKey,
  features: [
    "dashboard",
    "ai-companion",
    "mood-tracking",
    "journal",
    "assessments",
    "guided-exercises",
    "resources",
    "appointments",
    "privacy-settings",
  ],
} as const;
