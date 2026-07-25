"use server";

import { prisma } from "@/server/db/prisma";
import { getPaymentProvider } from "@/server/payments/provider-factory";
import type { Prisma } from "@prisma/client";

export type RegeneratePixChargeResult =
  | { ok: true; pixCharge: { qrCodeBase64: string; qrCodeCopyPaste: string; expiresAt: string } }
  | { ok: false; error: "order_not_found" | "not_pix" | "already_paid" };

/**
 * Creates a genuinely new Pix charge for an order whose previous charge
 * expired, so "Gerar novo código" is never a dead end (UI-SPEC). No
 * session/auth exists for guest checkout in this phase — the order's own
 * unguessable cuid is the possession proof (same disposition as the
 * polling route's threat model entry, T-04-21).
 */
export async function regeneratePixChargeAction(orderId: string): Promise<RegeneratePixChargeResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  if (!order) {
    return { ok: false, error: "order_not_found" };
  }

  const payment = order.payments[0];
  if (!payment || payment.method !== "pix") {
    return { ok: false, error: "not_pix" };
  }

  if (order.status === "paid" || payment.status === "approved") {
    return { ok: false, error: "already_paid" };
  }

  const provider = getPaymentProvider();
  const newCharge = await provider.createPixCharge({
    orderId: order.id,
    amountCents: order.totalCents,
    customerName: order.guestName ?? "Cliente",
    customerEmail: order.guestEmail ?? "",
    expiresInMinutes: 15,
  });

  // Replaces the QR/copy-paste/expiry fields with the fresh charge's values
  // (spreading newCharge last so its fields win) while still preserving the
  // merge discipline established in handle-webhook-event.ts (any
  // lastWebhookRaw audit trail from the expired charge survives under the
  // spread, just superseded by the new charge's top-level fields). The same
  // Payment row is reused — a new one is never created.
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerPaymentId: newCharge.providerPaymentId,
      status: "pending",
      rawPayload: {
        ...(payment.rawPayload as Record<string, unknown> ?? {}),
        ...newCharge,
        regeneratedAt: new Date().toISOString(),
      } as Prisma.InputJsonValue,
    },
  });

  return {
    ok: true,
    pixCharge: {
      qrCodeBase64: newCharge.qrCodeBase64,
      qrCodeCopyPaste: newCharge.qrCodeCopyPaste,
      expiresAt: newCharge.expiresAt.toISOString(),
    },
  };
}
