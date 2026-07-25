"use server";

import { getPaymentProvider } from "@/server/payments/provider-factory";
import type { InstallmentOption } from "@/server/payments/payment-provider";

/**
 * Thin Server Action wrapper around the active PaymentProvider's
 * (synchronous) getInstallmentOptions method — client components cannot
 * import provider-factory.ts directly (it's `server-only`-guarded), so
 * pagamento-form.tsx calls this instead.
 */
export async function getInstallmentOptionsAction(amountCents: number): Promise<InstallmentOption[]> {
  return getPaymentProvider().getInstallmentOptions(amountCents);
}
