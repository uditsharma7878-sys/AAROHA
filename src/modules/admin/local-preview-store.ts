import { buildAuditLogRecord } from "@/modules/audit";
import { FALLBACK_CMS_RESOURCES } from "@/modules/wellness/resources-catalog";
import type { FeatureFlagKey } from "@/modules/feature-flags";
import { canProfessionalProvideServices } from "@/modules/professional/booking-engine";
import { getLocalProfessionalStore } from "@/modules/professional/local-preview-store";
import type {
  AdminAnnouncement,
  AdminAuditEntry,
  AdminCmsResource,
  AdminFeatureFlagRecord,
  AdminMetricsSnapshot,
  AdminModerationItem,
  AdminPlatformSetting,
  AdminReviewApplication,
  AdminUserRecord,
  BreakGlassEventRecord,
} from "./types";

interface LocalAdminStore {
  users: AdminUserRecord[];
  internshipApps: AdminReviewApplication[];
  professionalApps: AdminReviewApplication[];
  cmsResources: AdminCmsResource[];
  moderationQueue: AdminModerationItem[];
  announcements: AdminAnnouncement[];
  featureFlags: Record<FeatureFlagKey, AdminFeatureFlagRecord>;
  settings: AdminPlatformSetting[];
  auditLogs: AdminAuditEntry[];
  breakGlassEvents: BreakGlassEventRecord[];
}

function createInitialStore(): LocalAdminStore {
  const now = new Date().toISOString();
  return {
    // Only the local preview operator account exists initially; zero fake end-users or clinicians.
    users: [
      {
        id: "00000000-0000-4000-8000-000000000001",
        displayName: "Local Super Admin Preview",
        preferredLocale: "en",
        primaryRole: "super_admin",
        roles: ["super_admin"],
        accountStatus: "active",
        is18PlusVerified: true,
        createdAt: now,
      },
    ],
    internshipApps: [],
    professionalApps: [],
    cmsResources: FALLBACK_CMS_RESOURCES.map((r) => ({
      ...r,
      published: true,
      updatedAt: now,
    })),
    moderationQueue: [],
    announcements: [],
    featureFlags: {
      appointments: {
        key: "appointments",
        enabled: false,
        description:
          "Disabled until verified psychologists and legal review are in place",
        updatedAt: now,
      },
      mentorship: {
        key: "mentorship",
        enabled: false,
        description: "Disabled until verified mentors are onboarded",
        updatedAt: now,
      },
      certificates: {
        key: "certificates",
        enabled: false,
        description:
          "Disabled until internship curriculum completion and legal wording review",
        updatedAt: now,
      },
      payments: {
        key: "payments",
        enabled: false,
        description: "Disabled at launch; crisis support is always free",
        updatedAt: now,
      },
    },
    settings: [
      {
        key: "crisis_banner_enforced",
        valueJson: { enabled: true },
        description:
          "Always keep persistent crisis support accessible across all portals",
        updatedAt: now,
      },
      {
        key: "registrations_open_18_plus",
        valueJson: { enabled: true },
        description:
          "Allow verified 18+ account registration while blocking minors",
        updatedAt: now,
      },
      {
        key: "ai_user_daily_quota",
        valueJson: { value: 25 },
        description:
          "Maximum AI companion requests per verified adult per UTC day",
        updatedAt: now,
      },
      {
        key: "ai_global_daily_quota",
        valueJson: { value: 500 },
        description:
          "Maximum platform-wide free AI companion requests per UTC day",
        updatedAt: now,
      },
    ],
    auditLogs: [],
    breakGlassEvents: [],
  };
}

const globalForAdmin = globalThis as unknown as {
  __aarohLocalAdminStore?: LocalAdminStore;
};

export function getLocalAdminStore(): LocalAdminStore {
  if (!globalForAdmin.__aarohLocalAdminStore) {
    globalForAdmin.__aarohLocalAdminStore = createInitialStore();
  }
  return globalForAdmin.__aarohLocalAdminStore;
}

export function resetLocalAdminStoreForTest(): void {
  globalForAdmin.__aarohLocalAdminStore = createInitialStore();
}

export function appendLocalAdminAuditLog(input: {
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  reason?: string | null;
  metadata?: Record<string, unknown>;
}): AdminAuditEntry {
  const sanitized = buildAuditLogRecord(input);
  const entry: AdminAuditEntry = {
    id: crypto.randomUUID(),
    actorUserId: sanitized.actorUserId,
    action: sanitized.action,
    resourceType: sanitized.resourceType,
    resourceId: sanitized.resourceId,
    reason: sanitized.reason,
    metadata: sanitized.metadata,
    createdAt: sanitized.createdAt,
  };
  const adminStore = getLocalAdminStore();
  adminStore.auditLogs.unshift(entry);
  if (adminStore.auditLogs.length > 200) {
    adminStore.auditLogs = adminStore.auditLogs.slice(0, 200);
  }
  return entry;
}

export function computeLocalAdminMetrics(): AdminMetricsSnapshot {
  const store = getLocalAdminStore();
  const proStore = getLocalProfessionalStore();
  const activeUsers = store.users.filter((u) => u.accountStatus === "active");
  const suspendedUsers = store.users.filter(
    (u) => u.accountStatus === "suspended"
  );
  const verifiedProfessionals = proStore.profiles.filter((p) =>
    canProfessionalProvideServices(p)
  ).length;

  const internshipPending = store.internshipApps.filter(
    (a) => a.status === "pending" || a.status === "in_review"
  ).length;
  const professionalPending = store.professionalApps.filter((a) =>
    ["submitted", "pending_verification", "under_review", "pending", "in_review"].includes(
      a.status
    )
  ).length;

  const totalAppts = proStore.appointments.length;
  const upcomingAppts = proStore.appointments.filter(
    (a) => a.status === "booked" || a.status === "confirmed"
  ).length;
  const completedAppts = proStore.appointments.filter(
    (a) => a.status === "completed"
  ).length;

  return {
    users: {
      total: store.users.length,
      active: activeUsers.length,
      suspended: suspendedUsers.length,
    },
    applications: {
      internshipTotal: store.internshipApps.length,
      internshipPending,
      professionalTotal: store.professionalApps.length,
      professionalPending,
    },
    verifiedProfessionals,
    pendingVerifications: internshipPending + professionalPending,
    resourceUsage: {
      publishedGuides: store.cmsResources.filter((r) => r.published).length,
      draftGuides: store.cmsResources.filter((r) => !r.published).length,
      aggregateMoodLogs: 0,
      aggregateCheckIns: 0,
      aggregateAssessments: 0,
      activeAnnouncements: store.announcements.filter((a) => a.active).length,
    },
    moderationCounts: {
      open: store.moderationQueue.filter((m) => m.status === "open").length,
      underReview: store.moderationQueue.filter(
        (m) => m.status === "under_review"
      ).length,
      resolvedOrDismissed: store.moderationQueue.filter(
        (m) => m.status === "resolved" || m.status === "dismissed"
      ).length,
    },
    appointmentStats: {
      flagEnabled: store.featureFlags.appointments.enabled,
      total: totalAppts,
      upcoming: upcomingAppts,
      completed: completedAppts,
    },
  };
}
