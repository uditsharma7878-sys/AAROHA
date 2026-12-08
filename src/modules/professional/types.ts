export type ProfessionalVerificationStatus =
  | "submitted"
  | "pending_verification"
  | "under_review"
  | "approved"
  | "rejected"
  | "suspended";

export type AppointmentStatus =
  | "booked"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rescheduled"
  | "no_show";

export type SessionFormat = "video" | "audio" | "chat";

export type PolicyOutcome = "none" | "within_policy" | "late_notice";

export interface ProfessionalApplicationRecord {
  id: string;
  userId: string;
  fullName: string;
  registrationCouncil: string;
  licenseReference: string;
  specialization: string;
  yearsExperience: number;
  languages: string[];
  practiceAreas: string[];
  bioSummary: string;
  status: ProfessionalVerificationStatus;
  reviewNote: string;
  credentialDocumentPath: string | null;
  credentialDocumentMime: string | null;
  credentialDocumentSizeBytes: number | null;
  identityDocumentPath: string | null;
  identityDocumentMime: string | null;
  identityDocumentSizeBytes: number | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfessionalProfileRecord {
  userId: string;
  displayName: string;
  headline: string;
  bio: string;
  registrationCouncil: string;
  licenseReference: string;
  specialization: string;
  practiceAreas: string[];
  languages: string[];
  sessionFormats: SessionFormat[];
  timezone: string;
  cancellationNoticeHours: number;
  rescheduleNoticeHours: number;
  mentorshipOptIn: boolean;
  confidentialityAcknowledged: boolean;
  verificationStatus: ProfessionalVerificationStatus;
  isPubliclyListed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilitySlotRecord {
  id: string;
  professionalUserId: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  sessionFormat: SessionFormat;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentRecord {
  id: string;
  clientUserId: string;
  clientDisplayName: string;
  professionalUserId: string;
  professionalDisplayName: string;
  slotId: string | null;
  startsAt: string;
  endsAt: string;
  sessionFormat: SessionFormat;
  status: AppointmentStatus;
  sessionConfidentialityConsent: boolean;
  consentRecordedAt: string;
  clientNote: string;
  cancellationReason: string;
  policyOutcome: PolicyOutcome;
  rescheduledFromId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfessionalNotificationRecord {
  id: string;
  userId: string;
  applicationId: string | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface AppointmentNotificationRecord {
  id: string;
  userId: string;
  appointmentId: string | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}
