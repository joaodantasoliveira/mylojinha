"use server";

import { validateCoupon, type CouponValidationResult } from "@/server/coupons/validate-coupon";

/**
 * Thin Server Action wrapper around validateCoupon — this is the pre-order
 * preview validation the pagamento step's "Aplicar" button calls (default
 * `prisma` client, no `tx`); the final authoritative check happens again
 * inside createOrder's transaction (plan 04-03), so a stale/expired coupon
 * can never slip through even if this preview call momentarily disagreed.
 */
export async function validateCouponAction(
  code: string,
  subtotalCents: number,
): Promise<CouponValidationResult> {
  return validateCoupon(code, subtotalCents);
}
