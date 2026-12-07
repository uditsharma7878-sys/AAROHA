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
