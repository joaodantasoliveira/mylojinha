/**
 * Single source of truth for the low-stock comparison. Deliberately kept
 * outside src/server/ so it can be imported directly by client components
 * (variant table UI) without pulling the Prisma/server-only module graph
 * into the client bundle — Next.js requires every top-level export of a
 * "use server" file to be an async function, so this pure sync helper
 * cannot live inside src/server/products/variants.ts alongside the Server
 * Actions. Both the variant table UI and the dashboard's "N produtos com
 * estoque baixo" count (plan 02-08) import this same function.
 */
export function isLowStock(variant: { stock: number; lowStockThreshold: number }): boolean {
  return variant.stock <= variant.lowStockThreshold;
}
