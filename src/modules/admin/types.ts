import type { AppLocale } from "@/i18n/routing";
import type { ResourceCategory } from "@/modules/wellness/resources-catalog";
import type { FeatureFlagKey } from "@/modules/feature-flags";
import type { AccountStatus } from "@/modules/auth/session";
import type { RoleKey } from "@/modules/rbac";

export interface AdminMetricsSnapshot {
  users: {
    total: number;
    active: number;
    suspended: number;
  };
  applications: {
    internshipTotal: number;
    internshipPending: number;
    professionalTotal: number;
    professionalPending: number;
  };
  verifiedProfessionals: number;
  pendingVerifications: number;
  resourceUsage: {
    publishedGuides: number;
    draftGuides: number;
    aggregateMoodLogs: number;
    aggregateCheckIns: number;
    aggregateAssessments: number;
    activeAnnouncements: number;
  };
  moderationCounts: {
    open: number;
    underReview: number;
    resolvedOrDismissed: number;
  };
  appointmentStats: {
    flagEnabled: boolean;
    total: number;
    upcoming: number;
    completed: number;
  };
}

export interface AdminUserRecord {
  id: string;
  displayName: string;
  preferredLocale: AppLocale;
  primaryRole: RoleKey;
  roles: RoleKey[];
  accountStatus: AccountStatus;
  is18PlusVerified: boolean;
  createdAt: string;
}

export interface AdminReviewApplication {
  id: string;
  kind: "internship" | "professional";
  userId: string;
  applicantName: string;
  organizationOrCouncil: string;
  credentialOrProgram: string;
  summary: string;
  status: string;
  reviewNote: string;
  batchCode?: string | null;
  mentorLabel?: string | null;
  documentPath?: string | null;
  credentialDocumentPath?: string | null;
  identityDocumentPath?: string | null;
  learningSummary?: {
    completedModules: number;
    totalModules: number;
    passedQuizzes: number;
    submittedAssignments: number;
    completedSimulations: number;
    totalSimulations: number;
  };
  reviewedAt: string | null;
  createdAt: string;
}

export interface AdminCmsResource {
  id: string;
  slug: string;
  locale: AppLocale;
  category: ResourceCategory;
  durationMinutes: number;
  title: string;
  summary: string;
  body: string;
  published: boolean;
  updatedAt: string;
}

export interface AdminModerationItem {
  id: string;
  targetType:
    "community_post" | "comment" | "resource_feedback" | "safety_report";
  targetId: string;
  reasonCategory:
    "harassment" | "misinformation" | "self_harm_signal" | "spam" | "other";
  summary: string;
  status: "open" | "under_review" | "resolved" | "dismissed";
  resolutionNote: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminAnnouncement {
  id: string;
  title: string;
  body: string;
  severity: "info" | "advisory" | "maintenance";
  targetArea: "all" | "public" | "app" | "internship" | "professional";
  active: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface AdminFeatureFlagRecord {
  key: FeatureFlagKey;
  enabled: boolean;
  description: string;
  updatedAt: string;
}

export interface AdminPlatformSetting {
  key: string;
  valueJson: Record<string, unknown>;
  description: string;
  updatedAt: string;
}

export interface AdminAuditEntry {
  id: string;
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export type BreakGlassScope =
  "imminent_life_safety" | "legal_court_order" | "regulatory_mandate";

export interface BreakGlassEventRecord {
  id: string;
  invokedByUserId: string;
  targetUserId: string | null;
  scope: BreakGlassScope;
  referenceTicket: string;
  justification: string;
  expiresAt: string;
  createdAt: string;
}
