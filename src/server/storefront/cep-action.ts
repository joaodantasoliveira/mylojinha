"use server";

import { lookupCep } from "@/server/storefront/cep";
import { calculateShippingCost } from "@/server/storefront/shipping-cost";

/**
 * Thin Server Action wrappers around the server-only cep.ts/shipping-cost.ts
 * lookups (plan 04-02) — client components (entrega-form.tsx) cannot import
 * `import "server-only"`-guarded modules directly, so these actions cross
 * the client/server boundary. Both never throw (see cep.ts/shipping-cost.ts
 * docs), resolving to null on any failure — the caller must never block
 * "Continuar" on either of these (Pitfall 8 / threat T-04-09).
 */
export async function lookupCepAction(cep: string) {
  return lookupCep(cep);
}

export async function getShippingCostAction(cep: string) {
  return calculateShippingCost(cep);
}
