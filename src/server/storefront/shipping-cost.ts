import "server-only";
import { prisma } from "@/server/db/prisma";

/**
 * Computes shipping cost/ETA for a given CEP by matching it against active
 * ShippingRule CEP ranges (SHIP-02). Uses the same zero-padded 8-digit
 * lexicographic comparison pattern already established by
 * src/lib/validations/shipping.ts's shippingRuleSchema — both bounds are the
 * same fixed width, so a plain string comparison is valid range membership.
 *
 * Returns null if the CEP is malformed or no active rule covers it — callers
 * treat both cases identically as "no coverage" and must never hard-block
 * checkout on this (Pitfall 8 discipline applies to shipping the same way it
 * applies to the ViaCEP lookup itself).
 */
export async function calculateShippingCost(cep: string): Promise<{
  ruleId: string;
  label: string;
  priceCents: number;
  estimatedDays: number | null;
  freeShippingThresholdCents: number | null;
} | null> {
  const digits = cep.replace(/\D/g, "");
  if (digits.length !== 8) {
    return null;
  }

  const rules = await prisma.shippingRule.findMany({ where: { isActive: true } });

  const match = rules.find((rule) => digits >= rule.cepRangeStart && digits <= rule.cepRangeEnd);

  if (!match) {
    return null;
  }

  return {
    ruleId: match.id,
    label: match.label,
    priceCents: match.priceCents,
    estimatedDays: match.estimatedDays,
    freeShippingThresholdCents: match.freeShippingThresholdCents,
  };
}
