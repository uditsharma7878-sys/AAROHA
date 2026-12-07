import type { AppEnv } from "@/lib/env";

export const FEATURE_FLAG_KEYS = [
  "appointments",
  "mentorship",
  "certificates",
  "payments",
] as const;

export type FeatureFlagKey = (typeof FEATURE_FLAG_KEYS)[number];

export interface FeatureFlagDescriptor {
  key: FeatureFlagKey;
  enabled: boolean;
  reasonIfDisabled: string;
}

export type FeatureFlagState = Record<FeatureFlagKey, boolean>;

export const DEFAULT_FEATURE_FLAGS: Readonly<FeatureFlagState> = {
  appointments: false,
  mentorship: false,
  certificates: false,
  payments: false,
};

/**
 * Resolves runtime feature flags from validated environment configuration.
 * All gated capabilities default to false until real verified supply exists.
 */
export function getFeatureFlags(
  env?: Pick<
    AppEnv,
    | "FEATURE_FLAG_APPOINTMENTS"
    | "FEATURE_FLAG_MENTORSHIP"
    | "FEATURE_FLAG_CERTIFICATES"
    | "FEATURE_FLAG_PAYMENTS"
  >
): FeatureFlagState {
  if (!env) {
    return { ...DEFAULT_FEATURE_FLAGS };
  }

  return {
    appointments: env.FEATURE_FLAG_APPOINTMENTS,
    mentorship: env.FEATURE_FLAG_MENTORSHIP,
    certificates: env.FEATURE_FLAG_CERTIFICATES,
    payments: env.FEATURE_FLAG_PAYMENTS,
  };
}

/**
 * Checks whether a specific feature flag is currently active.
 */
export function isFeatureEnabled(
  key: FeatureFlagKey,
  flags: FeatureFlagState = DEFAULT_FEATURE_FLAGS
): boolean {
  return flags[key];
}
