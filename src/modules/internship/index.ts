import type { PermissionKey } from "@/modules/rbac";

export const INTERNSHIP_MODULE = {
  id: "internship",
  basePath: "/internship",
  requiredPermission: "internship.access" as PermissionKey,
  features: [
    "registration",
    "application",
    "modules",
    "assignments",
    "quizzes",
    "fictional-simulations",
    "mentorship",
    "community",
    "portfolio",
    "certificates",
  ],
} as const;

export * from "./types";
export * from "./curriculum";
export * from "./validators";
export * from "./certificates";
export * from "./local-preview-store";
