/**
 * Unimplemented payment provider interface (disabled at launch by feature flag).
 * Crisis support on AAROH is always free.
 */
export interface PaymentOrderRequest {
  userId: string;
  amountInrPaise: number;
  purpose: string;
}

export interface PaymentProvider {
  readonly enabled: false;
  createOrder(request: PaymentOrderRequest): Promise<never>;
  verifyWebhook(payload: string, signature: string): Promise<never>;
}

export class DisabledPaymentProvider implements PaymentProvider {
  readonly enabled = false as const;

  async createOrder(): Promise<never> {
    throw new Error("Payments are disabled by feature flag at launch.");
  }

  async verifyWebhook(): Promise<never> {
    throw new Error("Payments are disabled by feature flag at launch.");
  }
}
