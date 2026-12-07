import { describe, expect, it } from "vitest";
import { buildAuditLogRecord, sanitizeAuditMetadata } from "@/modules/audit";
import { evaluateLaunchAgeEligibility } from "@/modules/auth";

describe("audit sanitization & 18+ age gate", () => {
  it("redacts sensitive wellness and secret keys from audit metadata", () => {
    const sanitized = sanitizeAuditMetadata({
      roleAssigned: "psychology_student",
      journalEntry: "very private thoughts",
      nested: {
        chatMessage: "private message",
        apiKey: "secret-123",
      },
    });

    expect(sanitized.roleAssigned).toBe("psychology_student");
    expect(sanitized.journalEntry).toBe("[REDACTED]");
    expect(sanitized.nested).toEqual({
      chatMessage: "[REDACTED]",
      apiKey: "[REDACTED]",
    });
  });

  it("builds valid audit records", () => {
    const record = buildAuditLogRecord({
      actorUserId: "11111111-1111-4111-8111-111111111111",
      action: "role.assigned",
      resourceType: "user_roles",
      resourceId: "22222222-2222-4222-8222-222222222222",
      metadata: { moodScore: 2, targetRole: "psychology_student" },
    });

    expect(record.metadata).toEqual({
      moodScore: "[REDACTED]",
      targetRole: "psychology_student",
    });
  });

  it("blocks under-18 signups while classifying future age_group", () => {
    const teen = evaluateLaunchAgeEligibility(2011, true, 2026);
    expect(teen).toEqual({
      eligible: false,
      ageGroup: "teen_future",
      code: "UNDER_18_NOT_ELIGIBLE",
    });

    const adult = evaluateLaunchAgeEligibility(2000, true, 2026);
    expect(adult).toEqual({
      eligible: true,
      ageGroup: "adult_18_plus",
      code: "ELIGIBLE",
    });
  });
});
