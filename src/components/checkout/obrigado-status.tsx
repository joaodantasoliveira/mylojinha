"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  PaymentStatusPoller,
  type PaymentStatusUpdate,
} from "@/components/checkout/payment-status-poller";
import { PixPanel } from "@/components/checkout/pix-panel";
import { PurchaseTracker } from "@/components/checkout/purchase-tracker";

interface PixChargeData {
  qrCodeBase64: string;
  qrCodeCopyPaste: string;
  expiresAt: string;
}

/**
 * Client-side status coordinator for the thank-you page (CHK-05). Not
 * explicitly listed in the plan's `files_modified`, but required by the
 * plan's own architecture note ("driving the parent's rendered heading/
 * badge via a callback prop") — a Server Component page can't hold client
 * state, so this thin client wrapper owns it. Documented here as a Rule 3
 * (blocking) addition: without it, the poller has nowhere to report status
 * changes back to the heading/Pix-panel.
 *
 * Because this is a client component, it is still server-rendered on the
 * initial request with the server-fetched initial* props already applied —
 * no flash of a default/pending state before hydration.
 */
export function ObrigadoStatus({
  orderId,
  orderNumber,
  method,
  initialOrderStatus,
  initialPaymentStatus,
  initialPixCharge,
  totalCents,
}: {
  orderId: string;
  orderNumber: number;
  method: string;
  initialOrderStatus: string;
  initialPaymentStatus: string;
  initialPixCharge: PixChargeData | null;
  totalCents: number;
}) {
  const [orderStatus, setOrderStatus] = useState(initialOrderStatus);
  const [paymentStatus, setPaymentStatus] = useState(initialPaymentStatus);
  const [pixCharge, setPixCharge] = useState(initialPixCharge);

  function handleStatusChange(update: PaymentStatusUpdate) {
    setOrderStatus(update.orderStatus);
    setPaymentStatus(update.paymentStatus);
    if (update.pixCharge) {
      setPixCharge(update.pixCharge);
    }
  }

  const isPaid = orderStatus === "paid";
  const isRejected = paymentStatus === "rejected";
  const isPending = !isPaid && !isRejected;

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <PurchaseTracker orderId={orderId} orderStatus={orderStatus} valueCents={totalCents} />

      {isPaid && (
        <div className="flex flex-col items-center gap-2">
          <CheckCircle2 className="size-12 text-[#16a34a]" aria-hidden="true" />
          <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">Pedido confirmado!</h1>
        </div>
      )}

      {isRejected && (
        <div className="flex flex-col items-center gap-3">
          <XCircle className="size-12 text-destructive" aria-hidden="true" />
          <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">
            Não foi possível confirmar o pagamento
          </h1>
          <Link
            href="/checkout/pagamento"
            className="inline-flex h-11 items-center rounded-md bg-[var(--color-cta)] px-4 text-[16px] font-semibold text-white hover:bg-[var(--color-cta)]/90"
          >
            Tentar novamente
          </Link>
        </div>
      )}

      {isPending && (
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">Recebemos seu pedido</h1>
          <p className="text-[16px] leading-[1.5] text-muted-foreground">
            Assim que o pagamento for confirmado, você receberá um e-mail.
          </p>
        </div>
      )}

      <p className="text-[16px] leading-[1.5] text-foreground">Pedido #{orderNumber}</p>

      {isPending && (
        <PaymentStatusPoller
          orderId={orderId}
          initialPaymentStatus={paymentStatus}
          onStatusChange={handleStatusChange}
        />
      )}

      {isPending && method === "pix" && pixCharge && (
        <PixPanel
          orderId={orderId}
          qrCodeBase64={pixCharge.qrCodeBase64}
          qrCodeCopyPaste={pixCharge.qrCodeCopyPaste}
          expiresAt={pixCharge.expiresAt}
        />
      )}

      {isPending && method === "credit_card" && (
        <p className="text-[16px] leading-[1.5] text-muted-foreground">Processando pagamento...</p>
      )}
    </div>
  );
}
