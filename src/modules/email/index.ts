import type { AppEnv } from "@/lib/env";

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: "console" | "resend" | "supabase";
  mode: "live" | "preview" | "delegated";
  messageId?: string | undefined;
}

export interface EmailMessagePayload {
  to: string;
  locale: "en" | "hi" | "mr";
  actionUrl?: string;
}

/**
 * Swappable free-tier email provider interface.
 * Every outbound transactional email routes behind this contract so zero-budget
 * providers can change without touching auth or portal callers.
 */
export interface EmailProvider {
  readonly id: "console" | "resend" | "supabase";
  sendVerificationEmail(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult>;
  sendPasswordResetEmail(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult>;
  sendAccountDeletionNotice(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult>;
  sendSecurityAlert(
    payload: EmailMessagePayload & { summary: string }
  ): Promise<EmailDeliveryResult>;
}

const LOCALIZED_SUBJECTS = {
  verify: {
    en: "Verify your adult (18+) AAROH account",
    hi: "अपने 18+ आरोह खाते की पुष्टि करें",
    mr: "तुमच्या 18+ आरोह खात्याची पडताळणी करा",
  },
  reset: {
    en: "Reset your AAROH password",
    hi: "अपना आरोह पासवर्ड रीसेट करें",
    mr: "तुमचा आरोह पासवर्ड रीसेट करा",
  },
  deleted: {
    en: "Your AAROH account deletion request is complete",
    hi: "आपका आरोह खाता हटाने का अनुरोध पूरा हो गया है",
    mr: "तुमची आरोह खाते हटवण्याची विनंती पूर्ण झाली आहे",
  },
  security: {
    en: "Security notice for your AAROH account",
    hi: "आपके आरोह खाते के लिए सुरक्षा सूचना",
    mr: "तुमच्या आरोह खात्यासाठी सुरक्षा सूचना",
  },
} as const;

export class ConsoleEmailProvider implements EmailProvider {
  readonly id = "console" as const;

  private logPreview(kind: string, payload: EmailMessagePayload) {
    if (process.env.NODE_ENV !== "test") {
      const domain = payload.to.split("@")[1] ?? "unknown";
      console.info(
        `[AAROH][EmailProvider:console] kind=${kind} locale=${payload.locale} recipientDomain=${domain}`
      );
    }
  }

  async sendVerificationEmail(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult> {
    this.logPreview("verify", payload);
    return { delivered: true, provider: "console", mode: "preview" };
  }

  async sendPasswordResetEmail(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult> {
    this.logPreview("reset", payload);
    return { delivered: true, provider: "console", mode: "preview" };
  }

  async sendAccountDeletionNotice(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult> {
    this.logPreview("deleted", payload);
    return { delivered: true, provider: "console", mode: "preview" };
  }

  async sendSecurityAlert(
    payload: EmailMessagePayload & { summary: string }
  ): Promise<EmailDeliveryResult> {
    this.logPreview("security", payload);
    return { delivered: true, provider: "console", mode: "preview" };
  }
}

export class SupabaseBuiltInEmailProvider implements EmailProvider {
  readonly id = "supabase" as const;

  async sendVerificationEmail(): Promise<EmailDeliveryResult> {
    return { delivered: true, provider: "supabase", mode: "delegated" };
  }

  async sendPasswordResetEmail(): Promise<EmailDeliveryResult> {
    return { delivered: true, provider: "supabase", mode: "delegated" };
  }

  async sendAccountDeletionNotice(): Promise<EmailDeliveryResult> {
    return { delivered: true, provider: "supabase", mode: "delegated" };
  }

  async sendSecurityAlert(): Promise<EmailDeliveryResult> {
    return { delivered: true, provider: "supabase", mode: "delegated" };
  }
}

export class ResendFreeEmailProvider implements EmailProvider {
  readonly id = "resend" as const;

  constructor(
    private readonly apiKey: string,
    private readonly fromAddress: string
  ) {}

  private async postEmail(
    to: string,
    subject: string,
    text: string
  ): Promise<EmailDeliveryResult> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.fromAddress,
        to: [to],
        subject,
        text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Resend delivery failed with status ${response.status}`);
    }

    const data = (await response.json()) as { id?: string };
    return {
      delivered: true,
      provider: "resend",
      mode: "live",
      messageId: data.id,
    };
  }

  async sendVerificationEmail(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult> {
    const subject = LOCALIZED_SUBJECTS.verify[payload.locale];
    const body = payload.actionUrl
      ? `Please verify your adult (18+) AAROH account:\n${payload.actionUrl}`
      : "Please verify your adult (18+) AAROH account from your inbox confirmation link.";
    return this.postEmail(payload.to, subject, body);
  }

  async sendPasswordResetEmail(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult> {
    const subject = LOCALIZED_SUBJECTS.reset[payload.locale];
    const body = payload.actionUrl
      ? `Use this secure link to set a new password for AAROH:\n${payload.actionUrl}`
      : "A password reset was requested for your AAROH account.";
    return this.postEmail(payload.to, subject, body);
  }

  async sendAccountDeletionNotice(
    payload: EmailMessagePayload
  ): Promise<EmailDeliveryResult> {
    const subject = LOCALIZED_SUBJECTS.deleted[payload.locale];
    return this.postEmail(
      payload.to,
      subject,
      "Your AAROH account deletion and personal wellness data removal request has been processed."
    );
  }

  async sendSecurityAlert(
    payload: EmailMessagePayload & { summary: string }
  ): Promise<EmailDeliveryResult> {
    const subject = LOCALIZED_SUBJECTS.security[payload.locale];
    return this.postEmail(payload.to, subject, payload.summary);
  }
}

/**
 * Selects the configured free-tier EmailProvider cleanly without hardcoded keys.
 */
export function getEmailProvider(
  env: Pick<AppEnv, "EMAIL_PROVIDER" | "RESEND_API_KEY" | "EMAIL_FROM">
): EmailProvider {
  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY) {
    return new ResendFreeEmailProvider(env.RESEND_API_KEY, env.EMAIL_FROM);
  }
  if (env.EMAIL_PROVIDER === "supabase") {
    return new SupabaseBuiltInEmailProvider();
  }
  return new ConsoleEmailProvider();
}
