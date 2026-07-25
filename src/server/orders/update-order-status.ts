"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { orderStatusUpdateSchema, type OrderStatusUpdateInput } from "@/lib/validations/order";
import type { OrderStatus } from "@prisma/client";

/**
 * Forward-only transition map (per PITFALLS.md Pitfall 1 — the *webhook*
 * path should reject backward/out-of-order transitions). This map is kept
 * here as an advisory reference the admin UI can use to visually flag
 * "unusual" manual transitions, but is intentionally NOT enforced as a hard
 * server-side block for this Server Action — this is a manual admin
 * override path (distinct from the future Phase 4 webhook handler), and the
 * UI-SPEC's destructive-dialog copy for cancellation ("Esta ação deve ser
 * usada apenas em casos excepcionais") is the documented safeguard instead,
 * per this plan's threat model (T-02-16, disposition: accept).
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ["paid", "cancelled"],
  paid: ["processing", "cancelled", "charged_back"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["charged_back"],
  cancelled: [],
  charged_back: [],
};

export async function updateOrderStatus(orderId: string, input: OrderStatusUpdateInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = orderStatusUpdateSchema.parse(input);

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new Error("Pedido não encontrado");
  }

  // No-op guard: setting the exact same status with no tracking-code change
  // skips the write but still returns success (200-equivalent), avoiding a
  // pointless revalidation/update.
  const trackingCode = data.trackingCode ?? null;
  if (order.status === data.status && order.trackingCode === trackingCode) {
    return order;
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: data.status,
      trackingCode,
    },
  });

  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin/pedidos");

  return updated;
}
