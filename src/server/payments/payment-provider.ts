/**
 * Domain-shaped payment abstraction — no method, field, or type here may reference a
 * specific gateway's naming. Adapters (mock-adapter.ts, and future real adapters)
 * translate gateway-specific shapes into these types; checkout code and UI only ever
 * import from this file plus provider-factory.ts, never a concrete adapter class
 * directly. `provider.name` is the only sanctioned way to learn which adapter is
 * active — never hardcode a gateway-name string literal in checkout code (e.g. never
 * write `provider: "mock"` directly; always read `provider.name`).
 */

export type NormalizedPaymentStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "refunded"
  | "expired";

export interface CreatePixChargeInput {
  orderId: string;
  amountCents: number;
  customerName: string;
  customerEmail: string;
  customerDocument?: string;
  expiresInMinutes?: number;
}

export interface PixCharge {
  providerPaymentId: string;
  qrCodeBase64: string;
  qrCodeCopyPaste: string;
  expiresAt: Date;
  status: NormalizedPaymentStatus;
  raw: unknown;
}

export interface CreateCardChargeInput {
  orderId: string;
  amountCents: number;
  installments: number;
  cardToken: string;
  customerName: string;
  customerEmail: string;
}

export interface CardCharge {
  providerPaymentId: string;
  status: NormalizedPaymentStatus;
  installments: number;
  raw: unknown;
}

export interface InstallmentOption {
  installments: number;
  amountPerInstallmentCents: number;
  totalAmountCents: number;
  hasInterest: boolean;
}

export interface WebhookEvent {
  providerEventId: string;
  providerPaymentId: string;
  status: NormalizedPaymentStatus;
  raw: unknown;
}

export interface PaymentProvider {
  /** The adapter's own identifier (e.g. "mock"). The only sanctioned way for
   * calling code to learn which adapter is active. */
  readonly name: string;

  createPixCharge(input: CreatePixChargeInput): Promise<PixCharge>;

  createCardCharge(input: CreateCardChargeInput): Promise<CardCharge>;

  getPaymentStatus(providerPaymentId: string): Promise<NormalizedPaymentStatus>;

  getInstallmentOptions(amountCents: number): InstallmentOption[];

  verifyAndParseWebhook(
    rawBody: string,
    headers: Headers,
  ): Promise<WebhookEvent>;
}
