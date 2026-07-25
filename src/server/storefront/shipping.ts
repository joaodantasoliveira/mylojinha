import "server-only";
import { prisma } from "@/server/db/prisma";

/**
 * Returns the lowest configured active free-shipping threshold, in cents, or
 * null if no active ShippingRule has one configured. The free-shipping bar
 * (CART-02) must be omitted entirely when this returns null — never shown
 * empty/at-zero.
 */
export async function getActiveFreeShippingThreshold(): Promise<number | null> {
  const rule = await prisma.shippingRule.findFirst({
    where: { isActive: true, freeShippingThresholdCents: { not: null } },
    orderBy: { freeShippingThresholdCents: "asc" },
  });
  return rule?.freeShippingThresholdCents ?? null;
}
