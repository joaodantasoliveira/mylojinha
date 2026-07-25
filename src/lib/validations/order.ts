import { z } from "zod";

/**
 * Order status update schema — used by the admin's manual status-override
 * form (order-status-form.tsx) and re-validated server-side in
 * updateOrderStatus (never trust client-side zod alone, per threat model
 * T-02-08 pattern established in product/coupon validation).
 */
export const orderStatusUpdateSchema = z.object({
  status: z.enum([
    "awaiting_payment",
    "paid",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "charged_back",
  ]),
  trackingCode: z.string().optional().nullable(),
});

export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;
