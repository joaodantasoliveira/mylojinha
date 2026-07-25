import { prisma } from "@/server/db/prisma";
import { getPaymentProvider } from "@/server/payments/provider-factory";
import { handleWebhookEvent } from "@/server/orders/handle-webhook-event";

const TERMINAL_STATUSES = new Set(["approved", "rejected", "refunded"]);

/**
 * Polling/reconciliation endpoint — the thank-you page's live-updating
 * status poller calls this. If the DB status is already terminal-ish, it is
 * returned directly (no external call). Otherwise this reconciles via
 * `provider.getPaymentStatus`, independent of whether a webhook ever
 * arrives (ARCHITECTURE.md's "always reconcile" pattern) — and if the
 * reconciled status differs from the DB's current status, routes the update
 * through the exact same idempotent/forward-only/merge-safe
 * `handleWebhookEvent` a real webhook would use, so there is never a
 * parallel status-update code path.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  if (!order) {
    return Response.json({ error: "order_not_found" }, { status: 404 });
  }

  let payment = order.payments[0] ?? null;

  if (payment && !TERMINAL_STATUSES.has(payment.status)) {
    const provider = getPaymentProvider();
    const reconciledStatus = await provider.getPaymentStatus(payment.providerPaymentId);

    if (reconciledStatus !== payment.status) {
      await handleWebhookEvent(provider.name, {
        providerEventId: `reconcile_${payment.id}_${Date.now()}`,
        providerPaymentId: payment.providerPaymentId,
        status: reconciledStatus,
        raw: { source: "reconciliation_poll" },
      });

      // Re-fetch after handleWebhookEvent's transaction commits, so the
      // response reflects the up-to-date row (including merged rawPayload).
      const refreshed = await prisma.payment.findUnique({ where: { id: payment.id } });
      if (refreshed) {
        payment = refreshed;
      }
    }
  }

  const refreshedOrder = await prisma.order.findUnique({ where: { id: orderId } });

  const rawPayload = (payment?.rawPayload as Record<string, unknown> | null) ?? null;
  const pixCharge =
    payment?.method === "pix" && rawPayload && "qrCodeBase64" in rawPayload
      ? {
          qrCodeBase64: rawPayload.qrCodeBase64 as string,
          qrCodeCopyPaste: rawPayload.qrCodeCopyPaste as string,
          expiresAt: rawPayload.expiresAt as string,
        }
      : undefined;

  return Response.json({
    orderId: order.id,
    orderStatus: refreshedOrder?.status ?? order.status,
    paymentStatus: payment?.status ?? null,
    pixCharge,
  });
}
