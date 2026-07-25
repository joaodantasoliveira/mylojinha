import { z } from "zod";

/**
 * Shared coupon validation schema — used both by the admin form
 * (client-side, via react-hook-form's zodResolver) and by the coupon
 * Server Actions (server-side, re-validated per threat model T-02-14:
 * never trust client-side zod alone). Percent-type coupons are refined to
 * 1-100; fixed/free_shipping types only require a non-negative value.
 */
export const couponSchema = z
  .object({
    code: z
      .string()
      .min(1, "Código é obrigatório")
      .transform((value) => value.toUpperCase()),
    type: z.enum(["percent", "fixed", "free_shipping"]),
    value: z.number().int("Valor inválido"),
    minOrderCents: z.number().int().min(0).optional().nullable(),
    maxUses: z.number().int().positive().optional().nullable(),
    startsAt: z.date().optional().nullable(),
    expiresAt: z.date().optional().nullable(),
    isActive: z.boolean(),
  })
  .refine(
    (data) => data.type !== "percent" || (data.value >= 1 && data.value <= 100),
    {
      message: "Valor percentual deve estar entre 1 e 100",
      path: ["value"],
    },
  )
  .refine((data) => data.type === "percent" || data.value >= 0, {
    message: "Valor inválido",
    path: ["value"],
  })
  .refine(
    (data) =>
      !data.startsAt || !data.expiresAt || data.expiresAt > data.startsAt,
    {
      message: "Data de expiração deve ser posterior à data de início",
      path: ["expiresAt"],
    },
  );

export type CouponInput = z.infer<typeof couponSchema>;
