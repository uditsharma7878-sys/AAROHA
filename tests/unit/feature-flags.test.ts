import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEATURE_FLAGS,
  getFeatureFlags,
  isFeatureEnabled,
} from "@/modules/feature-flags";
import { parseEnv } from "@/lib/env";

describe("feature flags & env validation", () => {
  it("keeps appointments, mentorship, certificates, and payments off by default", () => {
    expect(DEFAULT_FEATURE_FLAGS).toEqual({
      appointments: false,
      mentorship: false,
      certificates: false,
      payments: false,
    });
    expect(isFeatureEnabled("appointments")).toBe(false);
    expect(isFeatureEnabled("payments")).toBe(false);
  });

  it("parses validated env flags cleanly", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      FEATURE_FLAG_APPOINTMENTS: "true",
      FEATURE_FLAG_PAYMENTS: "false",
    });

    const flags = getFeatureFlags(env);
    expect(flags.appointments).toBe(true);
    expect(flags.payments).toBe(false);
    expect(flags.mentorship).toBe(false);
  });

  it("rejects invalid Supabase URLs", () => {
    expect(() =>
      parseEnv({ NEXT_PUBLIC_SUPABASE_URL: "not-a-valid-url" })
    ).toThrow();
  });
});
