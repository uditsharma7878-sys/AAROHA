export type SupportedAuthMethod = "google" | "email_password";

/**
 * Unimplemented provider interface reserved for future SMS OTP support.
 * SMS OTP is intentionally disabled at launch to keep budget at zero.
 */
export interface PhoneOtpProvider {
  readonly enabled: false;
  sendOtp(phoneE164: string): Promise<never>;
  verifyOtp(phoneE164: string, code: string): Promise<never>;
}

export class UnimplementedPhoneOtpProvider implements PhoneOtpProvider {
  readonly enabled = false as const;

  async sendOtp(): Promise<never> {
    throw new Error("Phone OTP is disabled at launch.");
  }

  async verifyOtp(): Promise<never> {
    throw new Error("Phone OTP is disabled at launch.");
  }
}

export * from "./age-gate";
export * from "./rate-limit";
