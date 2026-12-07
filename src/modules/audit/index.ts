import { z } from "zod";

const SENSITIVE_KEY_PATTERN =
  /(journal|chat|message|prompt|response|mood|assessment|memory|password|token|secret|apikey|api_key|authorization|cookie|otp|phone)/i;

const auditInputSchema = z.object({
  actorUserId: z.string().uuid().nullable(),
  action: z.string().trim().min(2).max(120),
  resourceType: z.string().trim().min(2).max(80),
  resourceId: z.string().trim().max(120).nullable().optional(),
  reason: z.string().trim().max(500).nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type AuditLogInput = z.infer<typeof auditInputSchema>;

export interface AuditLogRecord {
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

function sanitizeValue(value: unknown, depth: number): unknown {
  if (depth > 4) {
    return "[TRUNCATED]";
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }
  if (value !== null && typeof value === "object") {
    return sanitizeAuditMetadata(value as Record<string, unknown>, depth + 1);
  }
  return value;
}

/**
 * Strips sensitive fields so audit logs never capture journal entries,
 * AI messages, mood notes, assessment answers, or credentials.
 */
export function sanitizeAuditMetadata(
  metadata: Record<string, unknown>,
  depth = 0
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = "[REDACTED]";
      continue;
    }
    sanitized[key] = sanitizeValue(value, depth);
  }
  return sanitized;
}

/**
 * Validates and builds an immutable, sanitized audit log payload.
 */
export function buildAuditLogRecord(input: AuditLogInput): AuditLogRecord {
  const parsed = auditInputSchema.parse(input);
  return {
    actorUserId: parsed.actorUserId,
    action: parsed.action,
    resourceType: parsed.resourceType,
    resourceId: parsed.resourceId ?? null,
    reason: parsed.reason ?? null,
    metadata: sanitizeAuditMetadata(parsed.metadata ?? {}),
    createdAt: new Date().toISOString(),
  };
}
