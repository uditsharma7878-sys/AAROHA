import { z } from "zod";

export const MAX_INTERNSHIP_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_INTERNSHIP_DOC_MIMES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const;

export type AllowedInternshipDocMime =
  (typeof ALLOWED_INTERNSHIP_DOC_MIMES)[number];

const MIME_TO_EXT: Record<AllowedInternshipDocMime, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
};

export interface DocumentValidationResult {
  ok: boolean;
  error?: string;
  mime?: AllowedInternshipDocMime;
  sizeBytes?: number;
  safeExtension?: string;
}

/**
 * Verifies magic bytes so spoofed Content-Type headers cannot smuggle arbitrary binaries.
 */
export function hasValidDocumentMagicBytes(
  bytes: Uint8Array,
  mime: AllowedInternshipDocMime
): boolean {
  if (bytes.length < 4) return false;

  if (mime === "application/pdf") {
    // %PDF-
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }

  if (mime === "image/png") {
    // 89 50 4E 47 0D 0A 1A 0A
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mime === "image/jpeg") {
    // FF D8 FF
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  return false;
}

/**
 * Validates MIME allowlist, file size <= 5 MB, and magic-byte header.
 */
export function validateInternshipDocument(params: {
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
}): DocumentValidationResult {
  const normalizedMime = params.mimeType.trim().toLowerCase();
  if (
    !(ALLOWED_INTERNSHIP_DOC_MIMES as readonly string[]).includes(
      normalizedMime
    )
  ) {
    return {
      ok: false,
      error: "Only PDF, PNG, or JPEG documents are allowed.",
    };
  }

  if (
    !Number.isFinite(params.sizeBytes) ||
    params.sizeBytes <= 0 ||
    params.sizeBytes > MAX_INTERNSHIP_DOC_BYTES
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
    safeExtension: MIME_TO_EXT[typedMime],
  };
}

/**
 * Generates a traversal-safe storage object path scoped strictly under `<userId>/`.
 */
export function buildSafeInternshipDocumentPath(params: {
  userId: string;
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
      .slice(0, 48) || "academic-doc";

  const ts = params.timestampMs ?? Date.now();
  const ext = MIME_TO_EXT[params.mime];
  return `${params.userId}/${ts}-${sanitizedSlug}.${ext}`;
}

export const internshipApplicationSchema = z.object({
  applicantName: z.string().trim().min(2).max(120),
  institution: z.string().trim().min(2).max(180),
  degreeProgram: z.string().trim().min(2).max(160),
  yearOfStudy: z.string().trim().min(2).max(60),
  statementSummary: z.string().trim().min(10).max(1500),
});

export const moduleProgressActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark_reading"),
    moduleId: z.string().trim().min(2).max(64),
  }),
  z.object({
    action: z.literal("submit_quiz"),
    moduleId: z.string().trim().min(2).max(64),
    answers: z.record(z.string().trim().min(1).max(32)),
  }),
  z.object({
    action: z.literal("submit_assignment"),
    moduleId: z.string().trim().min(2).max(64),
    responseText: z.string().trim().min(20).max(3000),
  }),
]);

export const simulationAttemptSchema = z.object({
  simulationId: z.string().trim().min(2).max(64),
  selectedOptionId: z.string().trim().min(1).max(64),
  reflectionNote: z.string().trim().max(1500).default(""),
});

export const communityPostSchema = z.object({
  action: z.literal("create_post"),
  topic: z.enum(["ethics", "study_notes", "case_discussion", "research_methods"]),
  title: z.string().trim().min(4).max(160),
  body: z.string().trim().min(10).max(2000),
});

export const communityCommentSchema = z.object({
  action: z.literal("create_comment"),
  postId: z.string().uuid(),
  body: z.string().trim().min(2).max(1000),
});

export const communityReactionSchema = z.object({
  action: z.literal("toggle_reaction"),
  postId: z.string().uuid(),
  reactionType: z.enum(["helpful", "insightful"]),
});

export const communityReportSchema = z.object({
  action: z.literal("report_post"),
  targetType: z.enum(["community_post", "comment"]),
  targetId: z.string().trim().min(1).max(120),
  reasonCategory: z.enum([
    "harassment",
    "misinformation",
    "self_harm_signal",
    "spam",
    "other",
  ]),
  summary: z.string().trim().min(4).max(500),
});

export const communityActionSchema = z.discriminatedUnion("action", [
  communityPostSchema,
  communityCommentSchema,
  communityReactionSchema,
  communityReportSchema,
]);
