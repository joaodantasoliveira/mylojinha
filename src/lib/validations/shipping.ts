import { z } from "zod";

/**
 * Shared shipping rule validation schema — used both by the admin form
 * (client-side, via react-hook-form's zodResolver) and by the shipping
 * rule Server Actions (server-side, re-validated per threat model T-02-15:
 * never trust client-side zod alone). CEP range is stored as two zero-padded
 * 8-digit numeric strings; a lexicographic comparison is valid because both
 * are the same fixed width.
 */
export const shippingRuleSchema = z
  .object({
    label: z.string().min(1, "Região é obrigatória"),
    cepRangeStart: z.string().regex(/^\d{8}$/, "CEP inicial inválido"),
    cepRangeEnd: z.string().regex(/^\d{8}$/, "CEP final inválido"),
    priceCents: z.number().int().min(0, "Preço inválido"),
    estimatedDays: z.number().int().positive().optional().nullable(),
    freeShippingThresholdCents: z.number().int().min(0).optional().nullable(),
    isActive: z.boolean(),
  })
  .refine((data) => data.cepRangeStart <= data.cepRangeEnd, {
    message: "CEP inicial deve ser menor ou igual ao CEP final",
    path: ["cepRangeStart"],
  });

export type ShippingRuleInput = z.infer<typeof shippingRuleSchema>;
