import { describe, expect, it } from "vitest";
import { MockAdapter, MOCK_PIX_AUTO_APPROVE_MS } from "./mock-adapter";

function buildMockAdapter() {
  return new MockAdapter();
}

describe("MockAdapter.createPixCharge", () => {
  it("returns a pending charge with QR data and an expiresAt roughly expiresInMinutes in the future", async () => {
    const adapter = buildMockAdapter();
    const before = Date.now();
    const charge = await adapter.createPixCharge({
      orderId: "order_1",
      amountCents: 10000,
      customerName: "Fulano de Tal",
      customerEmail: "fulano@example.com",
    });

    expect(typeof charge.providerPaymentId).toBe("string");
    expect(charge.providerPaymentId.length).toBeGreaterThan(0);
    expect(typeof charge.qrCodeCopyPaste).toBe("string");
    expect(charge.qrCodeCopyPaste.length).toBeGreaterThan(0);
    expect(typeof charge.qrCodeBase64).toBe("string");
    expect(charge.qrCodeBase64.length).toBeGreaterThan(0);
    expect(charge.status).toBe("pending");

    const expectedExpiry = before + 15 * 60 * 1000;
    const diff = Math.abs(charge.expiresAt.getTime() - expectedExpiry);
    expect(diff).toBeLessThan(5000);
  });
});

describe("MockAdapter.getPaymentStatus — Pix", () => {
  it("returns pending for a freshly-created Pix charge (elapsed < auto-approve threshold)", async () => {
    const adapter = buildMockAdapter();
    const charge = await adapter.createPixCharge({
      orderId: "order_2",
      amountCents: 5000,
      customerName: "Ciclana",
      customerEmail: "ciclana@example.com",
    });

    const status = await adapter.getPaymentStatus(charge.providerPaymentId);
    expect(status).toBe("pending");
  });

  it("returns approved for a Pix charge whose encoded timestamp is older than the auto-approve threshold", async () => {
    const adapter = buildMockAdapter();
    const oldTimestamp = Date.now() - MOCK_PIX_AUTO_APPROVE_MS - 1000;
    const oldId = `mock_pix_${oldTimestamp}_abc123`;

    const status = await adapter.getPaymentStatus(oldId);
    expect(status).toBe("approved");
  });
});

describe("MockAdapter.createCardCharge", () => {
  it("returns status rejected synchronously when cardToken contains 'decline'", async () => {
    const adapter = buildMockAdapter();
    const charge = await adapter.createCardCharge({
      orderId: "order_3",
      amountCents: 20000,
      installments: 1,
      cardToken: "mock_tok_decline_0002",
      customerName: "Beltrano",
      customerEmail: "beltrano@example.com",
    });

    expect(charge.status).toBe("rejected");
  });

  it("returns status approved synchronously for any non-decline token", async () => {
    const adapter = buildMockAdapter();
    const charge = await adapter.createCardCharge({
      orderId: "order_4",
      amountCents: 20000,
      installments: 3,
      cardToken: "mock_tok_valid_0001",
      customerName: "Sicrano",
      customerEmail: "sicrano@example.com",
    });

    expect(charge.status).toBe("approved");
  });
});

describe("MockAdapter.getInstallmentOptions", () => {
  it("has no interest for 1-3 installments and interest for 4+", () => {
    const adapter = buildMockAdapter();
    const options = adapter.getInstallmentOptions(30000);

    const noInterest = options.filter((o) => o.installments <= 3);
    expect(noInterest.length).toBe(3);
    for (const option of noInterest) {
      expect(option.hasInterest).toBe(false);
      expect(
        option.amountPerInstallmentCents * option.installments,
      ).toBe(option.totalAmountCents);
    }

    const withInterest = options.filter((o) => o.installments >= 4);
    expect(withInterest.length).toBeGreaterThan(0);
    for (const option of withInterest) {
      expect(option.hasInterest).toBe(true);
      expect(option.totalAmountCents).toBeGreaterThan(30000);
    }
  });
});

describe("MockAdapter.verifyAndParseWebhook", () => {
  it("parses a raw JSON body into a matching WebhookEvent", async () => {
    const adapter = buildMockAdapter();
    const rawBody = JSON.stringify({
      providerPaymentId: "mock_pix_123_abc",
      status: "approved",
      eventId: "evt_001",
    });

    const event = await adapter.verifyAndParseWebhook(rawBody, new Headers());

    expect(event.providerEventId).toBe("evt_001");
    expect(event.providerPaymentId).toBe("mock_pix_123_abc");
    expect(event.status).toBe("approved");
  });
});

describe("MockAdapter.getPaymentStatus — card outcome never re-derived from elapsed time", () => {
  it("returns approved for an old mock_card_approved_ id, never re-deriving from elapsed time", async () => {
    const adapter = buildMockAdapter();
    const veryOldTimestamp = Date.now() - 1000 * 60 * 60; // 1 hour, well past Pix threshold
    const oldApprovedId = `mock_card_approved_${veryOldTimestamp}_xyz`;

    const status = await adapter.getPaymentStatus(oldApprovedId);
    expect(status).toBe("approved");
  });

  it("returns rejected for an old mock_card_rejected_ id, never flipping to approved from elapsed time", async () => {
    const adapter = buildMockAdapter();
    const veryOldTimestamp = Date.now() - 1000 * 60 * 60; // 1 hour, well past Pix threshold
    const oldRejectedId = `mock_card_rejected_${veryOldTimestamp}_xyz`;

    const status = await adapter.getPaymentStatus(oldRejectedId);
    expect(status).toBe("rejected");
  });
});
