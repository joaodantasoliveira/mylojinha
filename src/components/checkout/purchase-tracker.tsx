"use client";

import { useEffect } from "react";
import { trackPurchase } from "@/lib/pixels/pixel-events";

/**
 * Fires trackPurchase exactly once per orderId per browser session, guarded
 * by a sessionStorage dedupe key (`purchase-tracked-{orderId}`) — satisfies
 * the "fires automatically, not double-counted within a browser session"
 * bar for PIXEL-02/v1 (see 04-07-PLAN.md Interfaces section; a server-side
 * Conversions API dedup is explicitly deferred as a v1.x enhancement, not
 * required by REQUIREMENTS.md's PIXEL-02 wording).
 *
 * Renders nothing. Re-runs its effect whenever `orderStatus` changes so it
 * correctly handles both the "already paid on first load" case (order.status
 * fetched server-side as "paid") and the "transitions to paid while the
 * customer is watching the poller" case identically — the dedupe key makes
 * both paths idempotent even across a page refresh/back-navigation.
 */
export function PurchaseTracker({
  orderId,
  orderStatus,
  valueCents,
}: {
  orderId: string;
  orderStatus: string;
  valueCents: number;
}) {
  useEffect(() => {
    if (orderStatus !== "paid") return;
    if (typeof window === "undefined") return;

    const dedupeKey = `purchase-tracked-${orderId}`;
    if (sessionStorage.getItem(dedupeKey)) return;

    trackPurchase({ orderId, valueCents });
    sessionStorage.setItem(dedupeKey, "1");
  }, [orderId, orderStatus, valueCents]);

  return null;
}
