import "server-only";
import { prisma } from "@/server/db/prisma";
import type { CouponType } from "@prisma/client";

export type CouponValidationResult =
  | {
      ok: true;
      discountCents: number;
      freeShipping: boolean;
      coupon: { id: string; code: string; type: CouponType };
    }
  | {
      ok: false;
      reason:
        | "not_found"
        | "inactive"
        | "expired"
        | "not_started"
        | "below_minimum"
        | "max_uses_reached";
      minOrderCents?: number;
    };

/**
 * Server-side coupon validation + discount calculation (COUP-02). Customer-
 * facing, requires no session, and only ever reads — usedCount increment
 * happens inside the order-creation transaction (plan 04-03), not here.
 *
 * The optional `client` param (defaulting to the shared `prisma` singleton)
 * lets plan 04-03's order-creation transaction call this same function with
 * a `tx` client so coupon validation happens inside the atomic transaction,
 * not as a separate racy read (threat T-04-04: subtotalCents must always be
 * re-derived server-side from live variant prices by the caller before this
 * function is invoked — never trust a client-submitted subtotal).
 */
export async function validateCoupon(
  code: string,
  subtotalCents: number,
  client: Pick<typeof prisma, "coupon"> = prisma,
): Promise<CouponValidationResult> {
  const normalizedCode = code.toUpperCase();

  const coupon = await client.coupon.findUnique({ where: { code: normalizedCode } });

  if (!coupon) {
    return { ok: false, reason: "not_found" };
  }

  if (!coupon.isActive) {
    return { ok: false, reason: "inactive" };
  }

  const now = new Date();

  if (coupon.startsAt && coupon.startsAt > now) {
    return { ok: false, reason: "not_started" };
  }

  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { ok: false, reason: "expired" };
  }

  if (coupon.minOrderCents != null && subtotalCents < coupon.minOrderCents) {
    return { ok: false, reason: "below_minimum", minOrderCents: coupon.minOrderCents };
  }

  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
    return { ok: false, reason: "max_uses_reached" };
  }

  let discountCents = 0;
  let freeShipping = false;

  if (coupon.type === "percent") {
    discountCents = Math.round((subtotalCents * coupon.value) / 100);
  } else if (coupon.type === "fixed") {
    discountCents = Math.min(coupon.value, subtotalCents);
  } else if (coupon.type === "free_shipping") {
    discountCents = 0;
    freeShipping = true;
  }

  return {
    ok: true,
    discountCents,
    freeShipping,
    coupon: { id: coupon.id, code: coupon.code, type: coupon.type },
  };
}
