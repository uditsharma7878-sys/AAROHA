import type { PermissionKey } from "@/modules/rbac";

export const PROFESSIONAL_MODULE = {
  id: "professional",
  basePath: "/professional",
  requiredPermission: "professional.access" as PermissionKey,
  features: [
    "application",
    "credential-verification",
    "profile",
    "availability",
    "appointments",
    "notifications",
  ],
} as const;

export * from "./types";
export * from "./validators";
export * from "./booking-engine";
export * from "./local-preview-store";
