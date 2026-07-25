import type { OrderStatus } from "@prisma/client";

/**
 * Strict forward-only transition table for Order.status. Unlike
 * update-order-status.ts's ORDER_STATUS_TRANSITIONS (advisory-only, used by
 * the manual admin-override Server Action), this map is the one the
 * order-creation flow (this plan) and the future webhook handler
 * (plan 04-06) treat as authoritative and enforce — a transition not listed
 * here must be rejected, never silently applied.
 */
export const ORDER_STATUS_FORWARD_MAP: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ["paid", "cancelled"],
  paid: ["processing", "cancelled", "charged_back"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  charged_back: [],
};

export function isForwardTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_FORWARD_MAP[from].includes(to);
}
