"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

const TERMINAL_STATUSES = new Set(["approved", "rejected", "refunded"]);
const POLL_INTERVAL_MS = 4000;
const POLL_WINDOW_MS = 5 * 60 * 1000; // 300_000 — bounded 5-minute window

export interface PaymentStatusUpdate {
  orderId: string;
  orderStatus: string;
  paymentStatus: string;
  pixCharge?: { qrCodeBase64: string; qrCodeCopyPaste: string; expiresAt: string };
}

/**
 * Live-updating payment status poller for the thank-you page (CHK-05). Owns
 * its own pending badge/spinner rendering, and drives the parent's heading
 * / Pix-panel state via the `onStatusChange` callback prop whenever the
 * polled status differs from the last known value — this is the chosen
 * architecture (callback-driven parent updates) rather than the poller
 * owning the full page heading itself.
 *
 * Stops polling immediately on a terminal status (approved/rejected/
 * refunded), or after a bounded 5-minute window, whichever comes first.
 */
export function PaymentStatusPoller({
  orderId,
  initialPaymentStatus,
  onStatusChange,
}: {
  orderId: string;
  initialPaymentStatus: string;
  onStatusChange?: (update: PaymentStatusUpdate) => void;
}) {
  const [displayStatus, setDisplayStatus] = useState(initialPaymentStatus);
  const [timedOut, setTimedOut] = useState(false);
  const statusRef = useRef(initialPaymentStatus);

  useEffect(() => {
    if (TERMINAL_STATUSES.has(initialPaymentStatus)) {
      return;
    }

    let cancelled = false;
    const startedAt = Date.now();

    const intervalId = setInterval(() => {
      if (Date.now() - startedAt >= POLL_WINDOW_MS) {
        clearInterval(intervalId);
        if (!cancelled) setTimedOut(true);
        return;
      }

      fetch(`/api/payment-status/${orderId}`)
        .then((res) => res.json())
        .then((data: PaymentStatusUpdate) => {
          if (cancelled || !data.paymentStatus) return;

          if (data.paymentStatus !== statusRef.current) {
            statusRef.current = data.paymentStatus;
            setDisplayStatus(data.paymentStatus);
            onStatusChange?.(data);
          }

          if (TERMINAL_STATUSES.has(data.paymentStatus)) {
            clearInterval(intervalId);
          }
        })
        .catch(() => {
          // Transient network error — try again on the next tick, do not
          // stop polling or surface a scary error for a single failed poll.
        });
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  if (TERMINAL_STATUSES.has(displayStatus)) {
    return null;
  }

  if (timedOut) {
    return (
      <p className="text-[16px] leading-[1.5] text-muted-foreground">
        Ainda processando. Você receberá um e-mail assim que confirmarmos.
      </p>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-full bg-[#d97706]/10 px-4 py-2 text-[13px] font-semibold leading-[1.3] text-[#d97706]">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      <span>Aguardando confirmação do pagamento...</span>
    </div>
  );
}
