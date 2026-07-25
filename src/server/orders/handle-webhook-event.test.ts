import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    paymentEvent: { create: vi.fn() },
    payment: { findFirst: vi.fn(), update: vi.fn() },
    order: { update: vi.fn() },
    $transaction: vi.fn(),
  },
}));

// mapNormalizedToDbStatus is imported from create-order.ts (never
// re-implemented in handle-webhook-event.ts) — mocked here as a lightweight
// module stub that mirrors the real switch, so this test file never has to
// pull in create-order.ts's own prisma/provider-factory/coupon/shipping
// dependency chain.
vi.mock("@/server/orders/create-order", () => ({
  mapNormalizedToDbStatus: (status: string) => {
    switch (status) {
      case "pending":
        return "pending";
      case "approved":
        return "approved";
      case "rejected":
        return "rejected";
      case "expired":
        return "rejected";
      case "refunded":
        return "refunded";
      default:
        throw new Error(`unexpected status: ${status}`);
    }
  },
}));

import { prisma } from "@/server/db/prisma";
import { handleWebhookEvent } from "./handle-webhook-event";
import type { WebhookEvent } from "@/server/payments/payment-provider";

const paymentEventCreateMock = prisma.paymentEvent.create as unknown as ReturnType<typeof vi.fn>;
const paymentFindFirstMock = prisma.payment.findFirst as unknown as ReturnType<typeof vi.fn>;
const paymentUpdateMock = prisma.payment.update as unknown as ReturnType<typeof vi.fn>;
const orderUpdateMock = prisma.order.update as unknown as ReturnType<typeof vi.fn>;
const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>;

function buildEvent(overrides: Partial<WebhookEvent> = {}): WebhookEvent {
  return {
    providerEventId: "evt_1",
    providerPaymentId: "mock_pix_1",
    status: "approved",
    raw: { mock: true },
    ...overrides,
  };
}

function buildPayment(overrides: Record<string, unknown> = {}) {
  return {
    id: "pay_1",
    orderId: "order_1",
    provider: "mock",
    providerPaymentId: "mock_pix_1",
    method: "pix",
    status: "pending",
    amountCents: 10000,
    rawPayload: null,
    ...overrides,
  };
}

function p2002Error() {
  const err = new Error("Unique constraint failed") as Error & { code: string };
  err.code = "P2002";
  return err;
}

beforeEach(() => {
  paymentEventCreateMock.mockReset().mockResolvedValue({});
  paymentFindFirstMock.mockReset();
  paymentUpdateMock.mockReset().mockResolvedValue({});
  orderUpdateMock.mockReset().mockResolvedValue({});
  transactionMock.mockReset().mockImplementation(async (arr: unknown[]) => arr);
});

describe("handleWebhookEvent", () => {
  it("Test 1: fresh approved event on a pending Payment -> PaymentEvent created, Payment approved, Order paid", async () => {
    paymentFindFirstMock.mockResolvedValue(buildPayment({ status: "pending" }));

    const result = await handleWebhookEvent("mock", buildEvent({ status: "approved" }));

    expect(paymentEventCreateMock).toHaveBeenCalledTimes(1);
    expect(paymentUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "pay_1" },
        data: expect.objectContaining({ status: "approved" }),
      }),
    );
    expect(orderUpdateMock).toHaveBeenCalledWith({
      where: { id: "order_1" },
      data: { status: "paid" },
    });
    expect(result).toEqual({ processed: true, orderId: "order_1", newStatus: "approved" });
  });

  it("Test 2: same providerEventId sent twice -> second call is a no-op duplicate, Payment/Order mutated only once total", async () => {
    paymentFindFirstMock.mockResolvedValue(buildPayment({ status: "pending" }));

    const first = await handleWebhookEvent("mock", buildEvent());
    expect(first).toEqual({ processed: true, orderId: "order_1", newStatus: "approved" });

    paymentEventCreateMock.mockRejectedValueOnce(p2002Error());
    const second = await handleWebhookEvent("mock", buildEvent());

    expect(second).toEqual({ processed: false, reason: "duplicate" });
    expect(paymentUpdateMock).toHaveBeenCalledTimes(1);
    expect(orderUpdateMock).toHaveBeenCalledTimes(1);
  });

  it("Test 3: out-of-order event (already approved, new event is pending) -> stale_or_backward, no mutation, event still recorded", async () => {
    paymentFindFirstMock.mockResolvedValue(buildPayment({ status: "approved" }));

    const result = await handleWebhookEvent("mock", buildEvent({ status: "pending" }));

    expect(result).toEqual({ processed: false, reason: "stale_or_backward" });
    expect(paymentEventCreateMock).toHaveBeenCalledTimes(1);
    expect(paymentUpdateMock).not.toHaveBeenCalled();
    expect(orderUpdateMock).not.toHaveBeenCalled();
  });

  it("Test 4: event references an unknown providerPaymentId -> payment_not_found, event still recorded", async () => {
    paymentFindFirstMock.mockResolvedValue(null);

    const result = await handleWebhookEvent("mock", buildEvent({ providerPaymentId: "mock_pix_missing" }));

    expect(result).toEqual({ processed: false, reason: "payment_not_found" });
    expect(paymentEventCreateMock).toHaveBeenCalledTimes(1);
    expect(paymentUpdateMock).not.toHaveBeenCalled();
  });

  it("Test 5: event status expired -> Payment.status rejected, Order.status untouched", async () => {
    paymentFindFirstMock.mockResolvedValue(buildPayment({ status: "pending" }));

    const result = await handleWebhookEvent("mock", buildEvent({ status: "expired" }));

    expect(paymentUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "rejected" }) }),
    );
    expect(orderUpdateMock).not.toHaveBeenCalled();
    expect(result).toEqual({ processed: true, orderId: "order_1", newStatus: "expired" });
  });

  it("Test 6 (revision fix): Payment.rawPayload is merged, never overwritten by event.raw", async () => {
    const existingRawPayload = {
      providerPaymentId: "x",
      qrCodeBase64: "abc",
      qrCodeCopyPaste: "0002...",
      expiresAt: "2026-01-01T00:00:00.000Z",
      status: "pending",
      raw: {},
    };
    paymentFindFirstMock.mockResolvedValue(buildPayment({ status: "pending", rawPayload: existingRawPayload }));

    const event = buildEvent({ status: "approved", raw: { newWebhookField: true } });
    await handleWebhookEvent("mock", event);

    const updateArgs = paymentUpdateMock.mock.calls[0][0];
    expect(updateArgs.data.rawPayload.qrCodeBase64).toBe("abc");
    expect(updateArgs.data.rawPayload.qrCodeCopyPaste).toBe("0002...");
    expect(updateArgs.data.rawPayload.lastWebhookRaw).toEqual({ newWebhookField: true });
    expect(updateArgs.data.rawPayload).not.toEqual(event.raw);
  });
});
