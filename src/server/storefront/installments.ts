import "server-only";
import { getPaymentProvider } from "@/server/payments/provider-factory";

export interface InstallmentSummary {
  count: number;
  perInstallmentCents: number;
}

export function getInstallmentSummary(amountCents: number): InstallmentSummary | null {
  const options = getPaymentProvider().getInstallmentOptions(amountCents);
  if (options.length === 0) return null;
  const best = options[options.length - 1]; // highest interest-free count, mirrors pagamento-form.tsx's maxInstallments logic
  return { count: best.installments, perInstallmentCents: best.amountPerInstallmentCents };
}

export function withInstallmentSummaries<T extends { basePriceCents: number }>(
  cards: T[],
): (T & { installmentSummary: InstallmentSummary | null })[] {
  return cards.map((c) => ({ ...c, installmentSummary: getInstallmentSummary(c.basePriceCents) }));
}
