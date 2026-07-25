import { z } from "zod";

/**
 * Shared product validation schema — used both by the product form
 * (client-side, via react-hook-form's zodResolver) and by the product
 * Server Actions (server-side, re-validated per threat model T-02-08:
 * never trust client-side zod alone).
 */
export const productSchema = z
  .object({
    title: z.string().min(1, "Título é obrigatório"),
    description: z.string().optional().nullable(),
    basePriceCents: z.number().int().positive("Preço inválido"),
    compareAtPriceCents: z.number().int().positive().optional().nullable(),
    sku: z.string().optional().nullable(),
    status: z.enum(["draft", "active", "archived"]),
    categoryIds: z.array(z.string()).default([]),
  })
  .refine(
    (data) =>
      data.compareAtPriceCents == null ||
      data.compareAtPriceCents > data.basePriceCents,
    {
      message:
        "Preço promocional deve ser maior que o preço base (é o preço 'de', riscado)",
      path: ["compareAtPriceCents"],
    },
  );

export type ProductInput = z.infer<typeof productSchema>;

/**
 * Variant validation schema — one per ProductVariant row (size/color
 * combination with independent stock). priceCents is nullable — when
 * absent, falls back to the parent product's basePriceCents (per
 * ARCHITECTURE.md).
 */
export const variantSchema = z.object({
  size: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  sku: z.string().min(1, "SKU é obrigatório"),
  priceCents: z.number().int().positive().optional().nullable(),
  stock: z.number().int().min(0, "Estoque inválido"),
  lowStockThreshold: z.number().int().positive().default(5),
});

export type VariantInput = z.infer<typeof variantSchema>;
