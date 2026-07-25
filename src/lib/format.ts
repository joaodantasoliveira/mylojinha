/**
 * Formats an integer amount of cents as a BRL currency string, e.g.
 * formatMoneyBRL(4990) => "R$ 49,90". Every screen displaying prices should
 * import this instead of reimplementing money formatting.
 */
export function formatMoneyBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}
