import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import type {
  AssignmentSubmissionRecord,
  CommunityPostRecord,
  InternshipApplicationRecord,
  InternshipCertificateRecord,
  InternshipNotificationRecord,
  ModuleProgressRecord,
  SimulationAttemptRecord,
} from "./types";

export interface LocalInternshipDocumentBlob {
  path: string;
  userId: string;
  mime: string;
  sizeBytes: number;
  bytes: Uint8Array;
  createdAt: string;
}

export interface LocalInternshipStore {
  applications: InternshipApplicationRecord[];
  notifications: InternshipNotificationRecord[];
  moduleProgress: Map<string, ModuleProgressRecord[]>;
  assignments: AssignmentSubmissionRecord[];
  simulationAttempts: SimulationAttemptRecord[];
  communityPosts: CommunityPostRecord[];
  certificates: InternshipCertificateRecord[];
  documents: Map<string, LocalInternshipDocumentBlob>;
}

function createInitialInternshipStore(): LocalInternshipStore {
  return {
    applications: [],
    notifications: [],
    moduleProgress: new Map(),
    assignments: [],
    simulationAttempts: [],
    communityPosts: [],
    certificates: [],
    documents: new Map(),
  };
}

const globalForInternship = globalThis as unknown as {
  __aarohLocalInternshipStore?: LocalInternshipStore;
};

export function getLocalInternshipStore(): LocalInternshipStore {
  if (!globalForInternship.__aarohLocalInternshipStore) {
    globalForInternship.__aarohLocalInternshipStore =
      createInitialInternshipStore();
  }
  return globalForInternship.__aarohLocalInternshipStore;
}

export function resetLocalInternshipStoreForTest(): void {
  globalForInternship.__aarohLocalInternshipStore =
    createInitialInternshipStore();
}

export function syncLocalInternshipAppToAdminQueue(
  app: InternshipApplicationRecord
): void {
  const adminStore = getLocalAdminStore();
  const existing = adminStore.internshipApps.find((item) => item.id === app.id);
  const mapped = {
    id: app.id,
    kind: "internship" as const,
    userId: app.userId,
    applicantName: app.applicantName,
    organizationOrCouncil: app.institution,
    credentialOrProgram: `${app.degreeProgram} (${app.yearOfStudy})`,
    summary: app.statementSummary,
    status: app.status,
    reviewNote: app.reviewNote,
    reviewedAt: app.reviewedAt,
    createdAt: app.createdAt,
  };
  if (existing) {
    Object.assign(existing, mapped);
  } else {
    adminStore.internshipApps.unshift(mapped);
  }
}

export function pushLocalInternshipNotification(input: {
  userId: string;
  applicationId: string | null;
  title: string;
  body: string;
}): InternshipNotificationRecord {
  const store = getLocalInternshipStore();
  const note: InternshipNotificationRecord = {
    id: crypto.randomUUID(),
    userId: input.userId,
    applicationId: input.applicationId,
    title: input.title,
    body: input.body,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(note);
  return note;
}
