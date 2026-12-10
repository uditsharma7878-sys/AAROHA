import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  clearAuthLock,
  getAuthLockStatus,
  recordFailedAuthAttempt,
  resetAuthRateLimitersForTest,
  sanitizeNextPath,
  UnimplementedPhoneOtpProvider,
} from "@/modules/auth";
import {
  ConsoleEmailProvider,
  getEmailProvider,
  ResendFreeEmailProvider,
  SupabaseBuiltInEmailProvider,
} from "@/modules/email";
import {
  buildUserWellnessRecommendations,
  NON_DIAGNOSTIC_ASSESSMENTS,
  scoreAssessment,
} from "@/modules/wellness";

describe("Phase 4 Auth Security, EmailProvider & Wellness Logic", () => {
  beforeEach(() => {
    resetAuthRateLimitersForTest();
  });

  it("enforces sliding-window rate limits and brute-force lockouts", () => {
    const key = "login:ip:127.0.0.1";
    expect(checkRateLimit(key, 2, 60_000, 1000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000, 2000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000, 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const email = "person@example.com";
    for (let i = 0; i < 4; i++) {
      expect(recordFailedAuthAttempt(email, 1000 + i * 100).locked).toBe(false);
    }
    const locked = recordFailedAuthAttempt(email, 2000);
    expect(locked.locked).toBe(true);
    expect(getAuthLockStatus(email, 2500).locked).toBe(true);

    clearAuthLock(email);
    expect(getAuthLockStatus(email, 3000).locked).toBe(false);
  });

  it("sanitizes post-auth redirects to prevent open redirects", () => {
    expect(sanitizeNextPath("/app/mood")).toBe("/app/mood");
    expect(sanitizeNextPath("//evil.example/steal")).toBe("/app");
    expect(sanitizeNextPath("https://evil.example/steal")).toBe("/app");
    expect(sanitizeNextPath(undefined)).toBe("/app");
  });

  it("selects configurable free-tier EmailProvider and keeps PhoneOtp disabled", async () => {
    expect(
      getEmailProvider({
        EMAIL_PROVIDER: "console",
        RESEND_API_KEY: undefined,
        EMAIL_FROM: "AAROH <no-reply@aaroh.local>",
      })
    ).toBeInstanceOf(ConsoleEmailProvider);

    expect(
      getEmailProvider({
        EMAIL_PROVIDER: "supabase",
        RESEND_API_KEY: undefined,
        EMAIL_FROM: "AAROH <no-reply@aaroh.local>",
      })
    ).toBeInstanceOf(SupabaseBuiltInEmailProvider);

    expect(
      getEmailProvider({
        EMAIL_PROVIDER: "resend",
        RESEND_API_KEY: "re_test_key",
        EMAIL_FROM: "AAROH <no-reply@aaroh.local>",
      })
    ).toBeInstanceOf(ResendFreeEmailProvider);

    const phoneOtp = new UnimplementedPhoneOtpProvider();
    expect(phoneOtp.enabled).toBe(false);
    await expect(phoneOtp.sendOtp()).rejects.toThrow(/disabled at launch/i);
  });

  it("scores original non-diagnostic assessments and computes data-driven recommendations", () => {
    expect(NON_DIAGNOSTIC_ASSESSMENTS).toHaveLength(3);

    const heavyScore = scoreAssessment("stress_load", {
      sl_1: 3,
      sl_2: 3,
      sl_3: 3,
      sl_4: 2,
      sl_5: 2,
    });
    expect(heavyScore.totalScore).toBe(13);
    expect(heavyScore.band).toBe("heavy");

    const steadyScore = scoreAssessment("rest_burnout", {
      rb_1: 0,
      rb_2: 1,
      rb_3: 0,
      rb_4: 1,
    });
    expect(steadyScore.band).toBe("steady");

    const emptyRecs = buildUserWellnessRecommendations({
      checkIns: [],
      moods: [],
      assessments: [],
      journalCount: 0,
    });
    expect(emptyRecs[0]?.reasonKey).toBe("first_check_in");

    const stressedRecs = buildUserWellnessRecommendations({
      checkIns: [
        {
          checkInDate: "2026-12-08",
          moodScore: 2,
          energyLevel: 2,
          stressLevel: 5,
          sleepHours: 5.0,
        },
      ],
      moods: [
        {
          id: "m1",
          moodScore: 2,
          emotionTags: ["tired"],
          recordedAt: "2026-12-08T10:00:00Z",
        },
        {
          id: "m2",
          moodScore: 2,
          emotionTags: ["anxious"],
          recordedAt: "2026-12-07T10:00:00Z",
        },
      ],
      assessments: [
        {
          assessmentKey: "stress_load",
          band: "heavy",
          createdAt: "2026-12-08T09:00:00Z",
        },
      ],
      journalCount: 0,
    });
    expect(stressedRecs.map((r) => r.reasonKey)).toEqual([
      "heavy_assessment",
      "high_stress",
      "low_sleep",
    ]);
  });
});
