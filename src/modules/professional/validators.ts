import { z } from "zod";
import {
  hasValidDocumentMagicBytes,
  MAX_INTERNSHIP_DOC_BYTES,
  type AllowedInternshipDocMime,
} from "@/modules/internship/validators";

export const MAX_PROFESSIONAL_DOC_BYTES = MAX_INTERNSHIP_DOC_BYTES;

export const ALLOWED_PROFESSIONAL_DOC_MIMES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const;

export const PRACTICE_AREA_OPTIONS = [
  "Stress & Burnout",
  "Anxiety & Overwhelm",
  "Academic & Career Transitions",
  "Relationship & Family Boundaries",
  "Grief & Life Changes",
  "Sleep & Mindfulness Habits",
] as const;

export const SUPPORTED_SESSION_FORMATS = ["video", "audio", "chat"] as const;

export const SUPPORTED_PRACTICE_LANGUAGES = [
  "en",
  "hi",
  "mr",
  "bn",
  "ta",
  "te",
  "kn",
  "gu",
] as const;

export function validateProfessionalDocument(params: {
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
}): {
  ok: boolean;
  error?: string;
  mime?: AllowedInternshipDocMime;
  sizeBytes?: number;
} {
  const normalizedMime = params.mimeType.trim().toLowerCase();
  if (
    !(ALLOWED_PROFESSIONAL_DOC_MIMES as readonly string[]).includes(
      normalizedMime
    )
  ) {
    return {
      ok: false,
      error: "Only PDF, PNG, or JPEG credential/identity documents are allowed.",
    };
  }

  if (
    !Number.isFinite(params.sizeBytes) ||
    params.sizeBytes <= 0 ||
    params.sizeBytes > MAX_PROFESSIONAL_DOC_BYTES
  ) {
    return {
      ok: false,
      error: "Document must be between 1 byte and 5 MB.",
    };
  }

  const typedMime = normalizedMime as AllowedInternshipDocMime;
  if (!hasValidDocumentMagicBytes(params.bytes, typedMime)) {
    return {
      ok: false,
      error: "File signature does not match the declared PDF/PNG/JPEG type.",
    };
  }

  return {
    ok: true,
    mime: typedMime,
    sizeBytes: params.sizeBytes,
  };
}

const MIME_TO_EXT: Record<AllowedInternshipDocMime, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
};

export function buildSafeProfessionalDocumentPath(params: {
  userId: string;
  docKind: "credential" | "identity";
  originalFilename: string;
  mime: AllowedInternshipDocMime;
  timestampMs?: number;
}): string {
  const fileSegment = params.originalFilename.split(/[/\\]/).pop() ?? "";
  const baseName = fileSegment.replace(/\.[^/.]+$/, "");
  const sanitizedSlug =
    baseName
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || params.docKind;

  const ts = params.timestampMs ?? Date.now();
  const ext = MIME_TO_EXT[params.mime];
  return `${params.userId}/${ts}-${params.docKind}-${sanitizedSlug}.${ext}`;
}

export const professionalApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  registrationCouncil: z.string().trim().min(2).max(160),
  licenseReference: z.string().trim().min(2).max(120),
  specialization: z.string().trim().min(2).max(160),
  yearsExperience: z.coerce.number().int().min(0).max(70).default(0),
  languages: z.array(z.string().trim().min(2).max(16)).min(1).max(8),
  practiceAreas: z.array(z.string().trim().min(2).max(80)).min(1).max(6),
  bioSummary: z.string().trim().min(10).max(2000),
});

export const professionalProfileUpdateSchema = z.object({
  headline: z.string().trim().max(200).default(""),
  bio: z.string().trim().max(2000).default(""),
  specialization: z.string().trim().min(2).max(160),
  practiceAreas: z.array(z.string().trim().min(2).max(80)).min(1).max(6),
  languages: z.array(z.string().trim().min(2).max(16)).min(1).max(8),
  sessionFormats: z.array(z.enum(SUPPORTED_SESSION_FORMATS)).min(1).max(3),
  timezone: z.string().trim().min(2).max(64).default("Asia/Kolkata"),
  cancellationNoticeHours: z.coerce.number().int().min(0).max(72).default(24),
  rescheduleNoticeHours: z.coerce.number().int().min(0).max(72).default(24),
  mentorshipOptIn: z.boolean().default(false),
  confidentialityAcknowledged: z.boolean().default(true),
  isPubliclyListed: z.boolean().default(false),
});

export const availabilitySlotCreateSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  timezone: z.string().trim().min(2).max(64).default("Asia/Kolkata"),
  sessionFormat: z.enum(SUPPORTED_SESSION_FORMATS).default("video"),
});

export const bookAppointmentSchema = z.object({
  action: z.literal("book"),
  professionalUserId: z.string().uuid(),
  slotId: z.string().uuid(),
  sessionConfidentialityConsent: z.literal(true),
  clientNote: z.string().trim().max(400).default(""),
});

export const rescheduleAppointmentSchema = z.object({
  action: z.literal("reschedule"),
  appointmentId: z.string().uuid(),
  newSlotId: z.string().uuid(),
});

export const cancelAppointmentSchema = z.object({
  action: z.literal("cancel"),
  appointmentId: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
});

export const appointmentActionSchema = z.discriminatedUnion("action", [
  bookAppointmentSchema,
  rescheduleAppointmentSchema,
  cancelAppointmentSchema,
]);

export const professionalAppointmentStatusSchema = z.object({
  appointmentId: z.string().uuid(),
  status: z.enum(["confirmed", "completed", "cancelled", "no_show"]),
  reason: z.string().trim().max(500).default(""),
});
