import "server-only";

import { prisma } from "@/server/db/prisma";
import { getPaymentProvider } from "@/server/payments/provider-factory";
import { validateCoupon } from "@/server/coupons/validate-coupon";
import { calculateShippingCost } from "@/server/storefront/shipping-cost";
import type {
  CardCharge,
  NormalizedPaymentStatus,
  PixCharge,
} from "@/server/payments/payment-provider";
import type { Prisma, PaymentStatus } from "@prisma/client";

/**
 * Maps the PaymentProvider's normalized status to the DB's PaymentStatus
 * enum. The DB enum has no "expired" value (per plan 04-01's design note),
 * so "expired" collapses to "rejected" at this persistence boundary. Shared
 * mapping logic — plan 04-06's webhook handler must import this same
 * function rather than re-implementing the switch inline, to avoid
 * divergent behavior between the two persistence call sites.
 */
export function mapNormalizedToDbStatus(status: NormalizedPaymentStatus): PaymentStatus {
  switch (status) {
    case "pending":
      return "pending";
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "expired":
      return "rejected"; // DB enum has no "expired" value (plan 04-01 design note)
    case "refunded":
      return "refunded";
  }
}

export interface CreateOrderInput {
  items: { variantId: string; quantity: number }[];
  customer: { name: string; email: string; phone: string };
  shippingAddress: {
    cep: string;
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  shippingRuleId: string;
  couponCode?: string;
  paymentMethod: "pix" | "credit_card";
  installments?: number;
  cardToken?: string;
  customerIp?: string;
  userAgent?: string;
}

export type CreateOrderResult =
  | { ok: true; orderId: string; orderNumber: number; payment: PixCharge | CardCharge }
  | { ok: false; error: "stock_conflict"; details: { variantId: string; title: string; available: number }[] }
  | { ok: false; error: "coupon_invalid"; reason: string }
  | { ok: false; error: "shipping_invalid" }
  | { ok: false; error: "empty_cart" }
  | { ok: false; error: "payment_provider_error"; orderId: string };

/** Thrown inside the $transaction callback to abort it entirely (Prisma
 * rolls back all writes when the callback throws) when any item's atomic
 * stock decrement fails its `stock >= quantity` guard. */
class StockConflictError extends Error {
  details: { variantId: string; title: string; available: number }[];
  constructor(details: { variantId: string; title: string; available: number }[]) {
    super("stock_conflict");
    this.details = details;
  }
}

/** Thrown inside the $transaction callback to abort it entirely when the
 * supplied coupon code fails validation. */
class CouponInvalidError extends Error {
  reason: string;
  constructor(reason: string) {
    super("coupon_invalid");
    this.reason = reason;
  }
}

/**
 * Atomically creates an Order + OrderItems, decrementing ProductVariant
 * stock inside a single Prisma transaction (never overselling — PITFALLS.md
 * Pitfall 2), then — strictly after the transaction commits — calls the
 * active PaymentProvider to create the actual charge and persists the
 * resulting Payment row with its true status (T-04-18: never a hardcoded
 * guess). Prices are always recomputed from live ProductVariant rows inside
 * the transaction; client-submitted prices are never read (T-04-05).
 */
export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  if (input.items.length === 0) {
    return { ok: false, error: "empty_cart" };
  }

  const shipping = await calculateShippingCost(input.shippingAddress.cep);
  if (!shipping) {
    return { ok: false, error: "shipping_invalid" };
  }

  type CreatedOrder = { id: string; orderNumber: number; totalCents: number };

  let order: CreatedOrder;
  try {
    order = (await prisma.$transaction(async (tx) => {
      const variantIds = input.items.map((item) => item.variantId);
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: true },
      });
      const variantMap = new Map(variants.map((variant) => [variant.id, variant]));

      let subtotalCents = 0;
      const orderItemsData: Array<{
        productVariant: { connect: { id: string } };
        productNameSnapshot: string;
        variantLabelSnapshot: string | null;
        priceCentsSnapshot: number;
        quantity: number;
        subtotalCents: number;
      }> = [];

      for (const item of input.items) {
        const variant = variantMap.get(item.variantId);
        if (!variant) {
          throw new StockConflictError([
            { variantId: item.variantId, title: "Produto", available: 0 },
          ]);
        }

        // Atomic conditional decrement — never read-then-write (PITFALLS.md
        // Pitfall 2). If the affected row count isn't 1, either the stock
        // was insufficient or the variant no longer exists; either way, we
        // abort the whole transaction so no partial decrement is committed.
        const decrementResult = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });

        if (decrementResult.count !== 1) {
          throw new StockConflictError([
            {
              variantId: item.variantId,
              title: variant.product.title,
              available: variant.stock,
            },
          ]);
        }

        const unitPriceCents = variant.priceCents ?? variant.product.basePriceCents;
        const lineSubtotalCents = unitPriceCents * item.quantity;
        subtotalCents += lineSubtotalCents;

        orderItemsData.push({
          productVariant: { connect: { id: item.variantId } },
          productNameSnapshot: variant.product.title,
          variantLabelSnapshot: [variant.size, variant.color].filter(Boolean).join(" / ") || null,
          priceCentsSnapshot: unitPriceCents,
          quantity: item.quantity,
          subtotalCents: lineSubtotalCents,
        });
      }

      let discountCents = 0;
      let couponId: string | null = null;
      let freeShipping = false;

      if (input.couponCode) {
        const couponResult = await validateCoupon(input.couponCode, subtotalCents, tx);
        if (!couponResult.ok) {
          throw new CouponInvalidError(couponResult.reason);
        }
        discountCents = couponResult.discountCents;
        freeShipping = couponResult.freeShipping;
        couponId = couponResult.coupon.id;
      }

      const shippingCents = freeShipping ? 0 : shipping.priceCents;
      const totalCents = subtotalCents - discountCents + shippingCents;

      const customer = await tx.customer.upsert({
        where: { email: input.customer.email },
        create: {
          email: input.customer.email,
          name: input.customer.name,
          phone: input.customer.phone,
        },
        update: {
          name: input.customer.name,
          phone: input.customer.phone,
        },
      });

      const createdOrder = await tx.order.create({
        data: {
          customerId: customer.id,
          status: "awaiting_payment",
          subtotalCents,
          discountCents,
          shippingCents,
          totalCents,
          shippingAddress: input.shippingAddress as unknown as Prisma.InputJsonValue,
          couponId,
          customerIp: input.customerIp,
          userAgent: input.userAgent,
          items: { create: orderItemsData },
        },
      });

      if (couponId) {
        await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
      }

      return createdOrder;
    })) as CreatedOrder;
  } catch (err) {
    if (err instanceof StockConflictError) {
      return { ok: false, error: "stock_conflict", details: err.details };
    }
    if (err instanceof CouponInvalidError) {
      return { ok: false, error: "coupon_invalid", reason: err.reason };
    }
    throw err;
  }

  // Outside the transaction — never hold a DB transaction open across an
  // external network call.
  const provider = getPaymentProvider();

  let charge: PixCharge | CardCharge;
  try {
    if (input.paymentMethod === "pix") {
      charge = await provider.createPixCharge({
        orderId: order.id,
        amountCents: order.totalCents,
        customerName: input.customer.name,
        customerEmail: input.customer.email,
        expiresInMinutes: 15,
      });
    } else {
      charge = await provider.createCardCharge({
        orderId: order.id,
        amountCents: order.totalCents,
        installments: input.installments ?? 1,
        cardToken: input.cardToken!,
        customerName: input.customer.name,
        customerEmail: input.customer.email,
      });
    }
  } catch {
    // Known v1 limitation: the order exists in awaiting_payment with no
    // Payment row. Out of this phase's scope; can be manually cancelled by
    // the admin or retried by a future dedicated retry endpoint.
    return { ok: false, error: "payment_provider_error", orderId: order.id };
  }

  // Payment.status always reflects the actual charge.status the provider
  // returned (never a hardcoded literal) and Payment.provider is always
  // read from provider.name (never a hardcoded gateway-name literal).
  await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: provider.name,
      providerPaymentId: charge.providerPaymentId,
      method: input.paymentMethod,
      status: mapNormalizedToDbStatus(charge.status),
      amountCents: order.totalCents,
      rawPayload: charge as unknown as Prisma.InputJsonValue,
    },
  });

  return { ok: true, orderId: order.id, orderNumber: order.orderNumber, payment: charge };
}
