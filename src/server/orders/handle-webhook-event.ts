import "server-only";

import { prisma } from "@/server/db/prisma";
import { mapNormalizedToDbStatus } from "@/server/orders/create-order";
import type { NormalizedPaymentStatus, WebhookEvent } from "@/server/payments/payment-provider";
import type { Prisma, PaymentStatus } from "@prisma/client";

export type HandleWebhookResult =
  | { processed: true; orderId: string; newStatus: NormalizedPaymentStatus }
  | { processed: false; reason: "duplicate" | "stale_or_backward" | "payment_not_found" };

/**
 * Strict forward-only transition table for Payment.status, mirroring
 * order-status.ts's ORDER_STATUS_FORWARD_MAP shape but scoped to
 * PaymentStatus. Enforced by handleWebhookEvent below so a stale/out-of-order
 * webhook (or reconciliation poll) can never regress a payment's status.
 */
const PAYMENT_STATUS_FORWARD_MAP: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["approved", "rejected", "refunded"],
  approved: ["refunded"],
  rejected: [],
  refunded: [],
};

function isPrismaUniqueConstraintError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    (e as { code: unknown }).code === "P2002"
  );
}

/**
 * Shared idempotent webhook-processing handler — the single function both
 * the real webhook route (/api/webhooks/mock, and any future real-provider
 * webhook route) and the polling/reconciliation route call, so there is
 * never a parallel status-update code path (PITFALLS.md Pitfall 1).
 *
 * Idempotency guard: the PaymentEvent unique constraint on
 * [provider, providerEventId] is inserted FIRST, before any business logic.
 * If the insert throws a Prisma unique-constraint violation (P2002), the
 * event has already been processed — return early without touching
 * Payment/Order a second time.
 *
 * Every delivered event is durably recorded (even payment_not_found /
 * stale_or_backward outcomes) so no raw payload is ever silently dropped.
 *
 * Payment.rawPayload is always MERGED into, never overwritten — see the
 * plan's Issue 3 revision-fix note. Overwriting it would destroy the full
 * charge shape (qrCodeBase64/qrCodeCopyPaste/expiresAt) plan 04-03 persisted
 * at order-creation time.
 */
export async function handleWebhookEvent(
  provider: string,
  event: WebhookEvent,
): Promise<HandleWebhookResult> {
  try {
    await prisma.paymentEvent.create({
      data: {
        provider,
        providerEventId: event.providerEventId,
        rawPayload: event.raw as Prisma.InputJsonValue,
      },
    });
  } catch (e) {
    if (isPrismaUniqueConstraintError(e)) {
      return { processed: false, reason: "duplicate" };
    }
    throw e;
  }

  const payment = await prisma.payment.findFirst({
    where: { provider, providerPaymentId: event.providerPaymentId },
  });

  if (!payment) {
    return { processed: false, reason: "payment_not_found" };
  }

  const mappedStatus = mapNormalizedToDbStatus(event.status);

  const isNoOp = mappedStatus === payment.status;
  const isLegalForwardTransition = PAYMENT_STATUS_FORWARD_MAP[payment.status].includes(mappedStatus);

  if (isNoOp || !isLegalForwardTransition) {
    return { processed: false, reason: "stale_or_backward" };
  }

  // Merge, never overwrite: preserve the original charge shape
  // (qrCodeBase64/qrCodeCopyPaste/expiresAt/etc.) while recording the latest
  // webhook event alongside it for debugging.
  const mergedRawPayload = {
    ...(payment.rawPayload as Record<string, unknown> ?? {}),
    lastWebhookRaw: event.raw,
    lastWebhookProcessedAt: new Date().toISOString(),
  };

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: mappedStatus,
        rawPayload: mergedRawPayload as Prisma.InputJsonValue,
      },
    }),
    ...(mappedStatus === "approved"
      ? [prisma.order.update({ where: { id: payment.orderId }, data: { status: "paid" as const } })]
      : []),
  ]);

  return { processed: true, orderId: payment.orderId, newStatus: event.status };
}
