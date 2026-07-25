import type {
  CardCharge,
  CreateCardChargeInput,
  CreatePixChargeInput,
  InstallmentOption,
  NormalizedPaymentStatus,
  PaymentProvider,
  PixCharge,
  WebhookEvent,
} from "./payment-provider";

/** Pix charges auto-approve once this many ms have elapsed since creation
 * (encoded in the providerPaymentId itself — stateless, serverless-safe).
 * 15 seconds: short enough to demo without a long wait, long enough to
 * observably show the "pending" spinner state first. */
export const MOCK_PIX_AUTO_APPROVE_MS = 15_000;

/** Max installment count offered by the mock. */
const MAX_INSTALLMENTS = 12;

/** Installments 1-3 are always interest-free. From 4x onward, a flat stub
 * surcharge of 1.99% per installment beyond the 3rd is applied to the total
 * (e.g. 4x => +1.99%, 5x => +3.98%, ...). This is not meant to be financially
 * accurate — the real gateway (chosen later) will own the real rate table. */
const NO_INTEREST_MAX_INSTALLMENTS = 3;
const SURCHARGE_RATE_PER_INSTALLMENT = 0.0199;

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** A static, valid tiny base64-encoded 1x1 transparent PNG placeholder.
 * A real adapter returns the gateway's actual QR image. */
const PLACEHOLDER_QR_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

export class MockAdapter implements PaymentProvider {
  readonly name = "mock";

  async createPixCharge(input: CreatePixChargeInput): Promise<PixCharge> {
    const createdAtEpochMs = Date.now();
    const providerPaymentId = `mock_pix_${createdAtEpochMs}_${randomSuffix()}`;
    const expiresInMinutes = input.expiresInMinutes ?? 15;
    const expiresAt = new Date(createdAtEpochMs + expiresInMinutes * 60 * 1000);

    return {
      providerPaymentId,
      qrCodeBase64: PLACEHOLDER_QR_BASE64,
      // Fake but realistically-shaped EMV-like "copia e cola" payload. Not a
      // real valid EMV checksum — just realistic-looking for UI development.
      qrCodeCopyPaste: `00020126580014BR.GOV.BCB.PIX0136${providerPaymentId}5204000053039865802BR5913Minha Loja6009SAO PAULO62070503***6304MOCK`,
      expiresAt,
      status: "pending",
      raw: { mock: true, orderId: input.orderId, amountCents: input.amountCents },
    };
  }

  async createCardCharge(input: CreateCardChargeInput): Promise<CardCharge> {
    const createdAtEpochMs = Date.now();
    // Card outcome is decided SYNCHRONOUSLY here (unlike Pix's time-based
    // auto-approve) and baked directly into the providerPaymentId, so
    // getPaymentStatus never has to (and must never) re-derive it from
    // elapsed time later.
    const isDeclined = input.cardToken.toLowerCase().includes("decline");
    const outcome: "approved" | "rejected" = isDeclined ? "rejected" : "approved";
    const providerPaymentId = `mock_card_${outcome}_${createdAtEpochMs}_${randomSuffix()}`;

    return {
      providerPaymentId,
      status: outcome,
      installments: input.installments,
      raw: { mock: true, orderId: input.orderId, amountCents: input.amountCents },
    };
  }

  async getPaymentStatus(
    providerPaymentId: string,
  ): Promise<NormalizedPaymentStatus> {
    if (providerPaymentId.startsWith("mock_pix_")) {
      const parts = providerPaymentId.split("_");
      const createdAtEpochMs = Number(parts[2]);
      const elapsed = Date.now() - createdAtEpochMs;
      return elapsed >= MOCK_PIX_AUTO_APPROVE_MS ? "approved" : "pending";
    }

    if (providerPaymentId.startsWith("mock_card_")) {
      // Card outcomes are decided synchronously and encoded in the ID at
      // creation time (unlike Pix's time-based auto-approve). Re-deriving a
      // card's status from elapsed time here would let an already-declined
      // card silently flip to approved once enough time passes — this exact
      // bug was caught in a revision pass and must not be reintroduced.
      if (providerPaymentId.startsWith("mock_card_approved_")) {
        return "approved";
      }
      if (providerPaymentId.startsWith("mock_card_rejected_")) {
        return "rejected";
      }
    }

    throw new Error(
      `MockAdapter.getPaymentStatus: unrecognized providerPaymentId shape: ${providerPaymentId}`,
    );
  }

  getInstallmentOptions(amountCents: number): InstallmentOption[] {
    const options: InstallmentOption[] = [];

    for (let installments = 1; installments <= MAX_INSTALLMENTS; installments++) {
      if (installments <= NO_INTEREST_MAX_INSTALLMENTS) {
        const totalAmountCents = amountCents;
        const amountPerInstallmentCents = Math.ceil(totalAmountCents / installments);
        options.push({
          installments,
          amountPerInstallmentCents,
          totalAmountCents,
          hasInterest: false,
        });
      } else {
        const surchargeRate =
          SURCHARGE_RATE_PER_INSTALLMENT *
          (installments - NO_INTEREST_MAX_INSTALLMENTS);
        const totalAmountCents = Math.round(amountCents * (1 + surchargeRate));
        const amountPerInstallmentCents = Math.ceil(totalAmountCents / installments);
        options.push({
          installments,
          amountPerInstallmentCents,
          totalAmountCents,
          hasInterest: true,
        });
      }
    }

    return options;
  }

  async verifyAndParseWebhook(
    rawBody: string,
    _headers: Headers,
  ): Promise<WebhookEvent> {
    // Real adapters MUST verify a signature header here before returning;
    // the mock intentionally skips this since there is no real gateway
    // secret yet.
    const parsed = JSON.parse(rawBody) as {
      providerPaymentId: string;
      status: NormalizedPaymentStatus;
      eventId: string;
    };

    return {
      providerEventId: parsed.eventId,
      providerPaymentId: parsed.providerPaymentId,
      status: parsed.status,
      raw: parsed,
    };
  }
}
