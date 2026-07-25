import { NextResponse } from "next/server";
import { getAdminSession } from "@/server/auth/session";
import type { NormalizedPaymentStatus } from "@/server/payments/payment-provider";

// DEV-ONLY: manual trigger for demoing/testing declined/expired/approved
// states without waiting for the mock Pix auto-approve delay. Not for
// production use — safe to leave in place since it only mutates
// mock-provider-created payments (providerPaymentId prefixed `mock_`), but
// should be reviewed before enabling a real gateway. Gated behind admin auth,
// same disposition pattern as the Phase 1 /api/dev/settings-test route.
//
// This posts a WebhookEvent-shaped payload to the real webhook route
// (POST /api/webhooks/mock), which does not exist yet — it lands in plan
// 04-06. Until then this route always returns { ok: false }, and becomes
// fully functional once 04-06 ships, with no changes needed here.

export async function POST(
  request: Request,
  { params }: { params: Promise<{ providerPaymentId: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return new Response("Not found", { status: 404 });
  }

  const { providerPaymentId } = await params;

  if (!providerPaymentId.startsWith("mock_")) {
    return NextResponse.json(
      { ok: false, note: "providerPaymentId must be mock-provider-created" },
      { status: 400 },
    );
  }

  const body = (await request.json()) as { status: NormalizedPaymentStatus };

  const webhookPayload = {
    providerPaymentId,
    status: body.status,
    eventId: `dev_trigger_${Date.now()}`,
  };

  try {
    const origin = new URL(request.url).origin;
    const res = await fetch(`${origin}/api/webhooks/mock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(webhookPayload),
    });
    const data = (await res.json().catch(() => null)) as unknown;
    return NextResponse.json({ ok: res.ok, data });
  } catch {
    return NextResponse.json({
      ok: false,
      note: "webhook route not yet implemented (lands in plan 04-06)",
    });
  }
}
