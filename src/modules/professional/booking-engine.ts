import type { PolicyOutcome, ProfessionalProfileRecord } from "./types";

export class DoubleBookingConflictError extends Error {
  readonly code = "SLOT_ALREADY_BOOKED";
  constructor(message = "This time slot has already been booked.") {
    super(message);
    this.name = "DoubleBookingConflictError";
  }
}

export function rangesOverlap(
  aStartIso: string,
  aEndIso: string,
  bStartIso: string,
  bEndIso: string
): boolean {
  const aStart = Date.parse(aStartIso);
  const aEnd = Date.parse(aEndIso);
  const bStart = Date.parse(bStartIso);
  const bEnd = Date.parse(bEndIso);
  return aStart < bEnd && aEnd > bStart;
}

export function canProfessionalProvideServices(
  profile: Pick<
    ProfessionalProfileRecord,
    "verificationStatus" | "isPubliclyListed"
  >
): boolean {
  return (
    profile.verificationStatus === "approved" &&
    profile.isPubliclyListed === true
  );
}

export function isAppointmentsServiceAvailable(params: {
  appointmentsFlagEnabled: boolean;
  approvedProfilesCount: number;
}): boolean {
  return params.appointmentsFlagEnabled && params.approvedProfilesCount > 0;
}

export function evaluateAppointmentPolicy(params: {
  startsAtIso: string;
  noticeHours: number;
  nowMs?: number;
}): {
  withinPolicy: boolean;
  policyOutcome: PolicyOutcome;
  hoursUntilStart: number;
} {
  const now = params.nowMs ?? Date.now();
  const startsMs = Date.parse(params.startsAtIso);
  const hoursUntilStart = (startsMs - now) / (1000 * 60 * 60);
  const withinPolicy = hoursUntilStart >= params.noticeHours;
  return {
    withinPolicy,
    policyOutcome: withinPolicy ? "within_policy" : "late_notice",
    hoursUntilStart: Math.round(hoursUntilStart * 10) / 10,
  };
}
