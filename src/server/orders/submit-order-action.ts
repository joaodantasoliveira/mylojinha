"use server";

import { headers } from "next/headers";
import { createOrder, type CreateOrderInput, type CreateOrderResult } from "@/server/orders/create-order";

/**
 * Thin Server Action wrapping createOrder. Reads customerIp/userAgent from
 * the real request headers (never client-submitted values) so checkout UI
 * never needs to know how to read request headers itself — it just calls
 * this one Server Action. Satisfies T-04-11 (repudiation mitigation: real
 * request evidence for chargeback disputes).
 *
 * Returns createOrder's result unmodified — including the `ok: true` case
 * where a card was synchronously declined. This action does no
 * interpretation of that result; revisao-form.tsx owns all branching.
 */
export async function submitOrderAction(
  input: Omit<CreateOrderInput, "customerIp" | "userAgent">,
): Promise<CreateOrderResult> {
  const headersList = await headers();
  const customerIp = headersList.get("x-forwarded-for") ?? undefined;
  const userAgent = headersList.get("user-agent") ?? undefined;

  return createOrder({ ...input, customerIp, userAgent });
}
