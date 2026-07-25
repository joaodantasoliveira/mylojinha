import { getPaymentProvider } from "@/server/payments/provider-factory";
import { handleWebhookEvent } from "@/server/orders/handle-webhook-event";

/**
 * Provider-specific webhook route — mock adapter today, one dedicated route
 * per real gateway later (each gateway has its own signature-verification
 * scheme, so `verifyAndParseWebhook` is adapter-owned, but the resulting
 * normalized WebhookEvent always flows through the same shared
 * `handleWebhookEvent`, never a parallel status-update path).
 *
 * Always responds 200 unless something genuinely unexpected happens (e.g.
 * malformed body, DB unreachable) — per PITFALLS.md Pitfall 1, gateways
 * retry on any non-2xx response, and a `duplicate`/`stale_or_backward`/
 * `payment_not_found` result is itself a "successfully handled, nothing
 * more to do" outcome from the gateway's perspective, not an error.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const provider = getPaymentProvider();
    const event = await provider.verifyAndParseWebhook(rawBody, req.headers);
    const result = await handleWebhookEvent(provider.name, event);
    return Response.json(result);
  } catch {
    return Response.json({ ok: false, error: "webhook_processing_failed" }, { status: 500 });
  }
}
