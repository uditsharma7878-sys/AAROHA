import { getLocalAdminStore } from "@/modules/admin/local-preview-store";
import {
  DoubleBookingConflictError,
  rangesOverlap,
} from "./booking-engine";
import type {
  AppointmentNotificationRecord,
  AppointmentRecord,
  AvailabilitySlotRecord,
  ProfessionalApplicationRecord,
  ProfessionalNotificationRecord,
  ProfessionalProfileRecord,
} from "./types";

export interface LocalProfessionalDocumentBlob {
  path: string;
  userId: string;
  docKind: "credential" | "identity";
  mime: string;
  sizeBytes: number;
  bytes: Uint8Array;
  createdAt: string;
}

export interface LocalProfessionalStore {
  applications: ProfessionalApplicationRecord[];
  profiles: ProfessionalProfileRecord[];
  slots: AvailabilitySlotRecord[];
  appointments: AppointmentRecord[];
  proNotifications: ProfessionalNotificationRecord[];
  appointmentNotifications: AppointmentNotificationRecord[];
  documents: Map<string, LocalProfessionalDocumentBlob>;
}

function createInitialProfessionalStore(): LocalProfessionalStore {
  // Strictly empty at initialization: zero fake/seeded professionals or slots.
  return {
    applications: [],
    profiles: [],
    slots: [],
    appointments: [],
    proNotifications: [],
    appointmentNotifications: [],
    documents: new Map(),
  };
}

const globalForProfessional = globalThis as unknown as {
  __aarohLocalProfessionalStore?: LocalProfessionalStore;
};

export function getLocalProfessionalStore(): LocalProfessionalStore {
  if (!globalForProfessional.__aarohLocalProfessionalStore) {
    globalForProfessional.__aarohLocalProfessionalStore =
      createInitialProfessionalStore();
  }
  return globalForProfessional.__aarohLocalProfessionalStore;
}

export function resetLocalProfessionalStoreForTest(): void {
  globalForProfessional.__aarohLocalProfessionalStore =
    createInitialProfessionalStore();
}

export function syncLocalProfessionalAppToAdminQueue(
  app: ProfessionalApplicationRecord
): void {
  const adminStore = getLocalAdminStore();
  const existing = adminStore.professionalApps.find((item) => item.id === app.id);
  const mapped = {
    id: app.id,
    kind: "professional" as const,
    userId: app.userId,
    applicantName: app.fullName,
    organizationOrCouncil: app.registrationCouncil,
    credentialOrProgram: app.licenseReference,
    summary: `${app.specialization} (${app.yearsExperience} yrs)`,
    status: app.status,
    reviewNote: app.reviewNote,
    reviewedAt: app.reviewedAt,
    createdAt: app.createdAt,
  };
  if (existing) {
    Object.assign(existing, mapped);
  } else {
    adminStore.professionalApps.unshift(mapped);
  }
}

export function pushLocalProfessionalNotification(input: {
  userId: string;
  applicationId: string | null;
  title: string;
  body: string;
}): ProfessionalNotificationRecord {
  const store = getLocalProfessionalStore();
  const note: ProfessionalNotificationRecord = {
    id: crypto.randomUUID(),
    userId: input.userId,
    applicationId: input.applicationId,
    title: input.title,
    body: input.body,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  store.proNotifications.unshift(note);
  return note;
}

export function pushLocalAppointmentNotification(input: {
  userId: string;
  appointmentId: string | null;
  title: string;
  body: string;
}): AppointmentNotificationRecord {
  const store = getLocalProfessionalStore();
  const note: AppointmentNotificationRecord = {
    id: crypto.randomUUID(),
    userId: input.userId,
    appointmentId: input.appointmentId,
    title: input.title,
    body: input.body,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  store.appointmentNotifications.unshift(note);
  return note;
}

/**
 * Synchronous atomic reservation matching Postgres `appointments_no_double_booking`
 * GiST exclusion constraint on `(professional_user_id, tstzrange(starts_at, ends_at, '[)'))`
 * where `status IN ('booked', 'confirmed')`.
 */
export function reserveLocalAppointmentAtomically(
  input: Omit<
    AppointmentRecord,
    "id" | "status" | "cancellationReason" | "policyOutcome" | "createdAt" | "updatedAt"
  >
): AppointmentRecord {
  const store = getLocalProfessionalStore();

  const conflict = store.appointments.find(
    (a) =>
      a.professionalUserId === input.professionalUserId &&
      (a.status === "booked" || a.status === "confirmed") &&
      rangesOverlap(a.startsAt, a.endsAt, input.startsAt, input.endsAt)
  );

  if (conflict) {
    throw new DoubleBookingConflictError(
      "This professional already has an active appointment in that time window."
    );
  }

  const now = new Date().toISOString();
  const created: AppointmentRecord = {
    ...input,
    id: crypto.randomUUID(),
    status: "booked",
    cancellationReason: "",
    policyOutcome: "none",
    createdAt: now,
    updatedAt: now,
  };

  store.appointments.unshift(created);
  return created;
}
