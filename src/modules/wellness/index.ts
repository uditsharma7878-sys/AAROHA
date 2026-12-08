import type { PermissionKey } from "@/modules/rbac";

export const WELLNESS_MODULE = {
  id: "wellness",
  basePath: "/app",
  requiredPermission: "wellness.access" as PermissionKey,
  features: [
    "dashboard",
    "daily-check-in",
    "mood-tracking",
    "journal",
    "assessments",
    "guided-exercises",
    "resources",
    "recommendations",
    "appointments",
    "privacy-settings",
  ],
} as const;

export * from "./assessments";
export * from "./recommendations";
export * from "./resources-catalog";
