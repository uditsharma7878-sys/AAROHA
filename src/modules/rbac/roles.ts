export const ROLES = [
  "guest",
  "adult_user",
  "internship_applicant",
  "psychology_student",
  "verified_psychologist",
  "admin",
  "super_admin",
] as const;

export type RoleKey = (typeof ROLES)[number];

export const PERMISSIONS = [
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
  "professional.apply",
  "professional.access",
  "admin.access",
  "admin.users.manage",
  "admin.reviews.decide",
  "admin.cms.manage",
  "admin.moderation.manage",
  "admin.flags.manage",
  "admin.audit.read",
  "admin.break_glass.invoke",
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];
