import { z } from "zod";

export const AGE_GROUPS = [
  "adult_18_plus",
  "teen_future",
  "child_future",
] as const;

export type AgeGroup = (typeof AGE_GROUPS)[number];

export const ageGateSchema = z.object({
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()),
  confirmed18Plus: z.boolean(),
});

export interface AgeEligibilityResult {
  eligible: boolean;
  ageGroup: AgeGroup;
  code: "ELIGIBLE" | "UNDER_18_NOT_ELIGIBLE";
}

/**
 * Evaluates launch 18+ eligibility conservatively using birth year and explicit
 * self-attestation. Under-18 users are blocked kindly while preserving age_group
 * classification in the data model for future legally reviewed tiers.
 */
export function evaluateLaunchAgeEligibility(
  birthYear: number,
  confirmed18Plus: boolean,
  referenceYear: number = new Date().getFullYear()
): AgeEligibilityResult {
  const approximateAge = referenceYear - birthYear;

  if (!confirmed18Plus || approximateAge < 18) {
    const futureGroup: AgeGroup =
      approximateAge >= 13 ? "teen_future" : "child_future";
    return {
      eligible: false,
      ageGroup: futureGroup,
      code: "UNDER_18_NOT_ELIGIBLE",
    };
  }

  return {
    eligible: true,
    ageGroup: "adult_18_plus",
    code: "ELIGIBLE",
  };
}
