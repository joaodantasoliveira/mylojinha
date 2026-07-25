"use client";

import { useEffect, useState } from "react";
import { regeneratePixChargeAction } from "@/server/orders/regenerate-pix-charge-action";
import { Button } from "@/components/ui/button";

const PENDING_AMBER = "#d97706";

function formatCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Pix payment panel (CHK-03/CHK-05) — rendered by the thank-you page only
 * while method is "pix" and status is not yet terminal-approved. QR/
 * copy-paste/expiry are DB-sourced props (survive a full page reload).
 *
 * The mock adapter's `qrCodeBase64` is a raw base64 string with no
 * `data:image/...` prefix (see mock-adapter.ts's PLACEHOLDER_QR_BASE64), so
 * this panel constructs the data URL itself and renders it with a plain
 * `<img>` tag rather than `next/image` (which would require the
 * `unoptimized` prop for a data URL and adds no real benefit for an
 * inline-generated image).
 */
export function PixPanel({
  orderId,
  qrCodeBase64: initialQrCodeBase64,
  qrCodeCopyPaste: initialQrCodeCopyPaste,
  expiresAt: initialExpiresAt,
}: {
  orderId: string;
  qrCodeBase64: string;
  qrCodeCopyPaste: string;
  expiresAt: string;
}) {
  const [qrCodeBase64, setQrCodeBase64] = useState(initialQrCodeBase64);
  const [qrCodeCopyPaste, setQrCodeCopyPaste] = useState(initialQrCodeCopyPaste);
  const [expiresAt, setExpiresAt] = useState(initialExpiresAt);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState(false);

  useEffect(() => {
    const intervalId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, []);

  const msRemaining = new Date(expiresAt).getTime() - now;
  const isExpired = msRemaining <= 0;
  const isUnderTwoMinutes = msRemaining > 0 && msRemaining < 2 * 60 * 1000;

  async function handleCopy() {
    await navigator.clipboard.writeText(qrCodeCopyPaste);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleRegenerate() {
    setIsRegenerating(true);
    setRegenerateError(false);
    const result = await regeneratePixChargeAction(orderId);
    setIsRegenerating(false);

    if (!result.ok) {
      setRegenerateError(true);
      return;
    }

    setQrCodeBase64(result.pixCharge.qrCodeBase64);
    setQrCodeCopyPaste(result.pixCharge.qrCodeCopyPaste);
    setExpiresAt(result.pixCharge.expiresAt);
    setNow(Date.now());
  }

  if (isExpired) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-[#f4f4f5] p-6 text-center">
        <p className="text-[16px] leading-[1.5] text-destructive">O código Pix expirou.</p>
        <Button type="button" onClick={handleRegenerate} disabled={isRegenerating} className="mx-auto w-fit">
          {isRegenerating ? "Gerando..." : "Gerar novo código"}
        </Button>
        {regenerateError && (
          <p className="text-[13px] leading-[1.3] text-destructive">
            Não foi possível gerar um novo código. Tente novamente.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-[#f4f4f5] p-6 text-center">
      <h2 className="text-[22px] font-semibold leading-[1.2] text-foreground">Pague com Pix</h2>
      <p className="text-[16px] leading-[1.5] text-muted-foreground">
        Abra o app do seu banco e escaneie o código, ou use o copia e cola abaixo.
      </p>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/png;base64,${qrCodeBase64}`}
        alt="QR Code Pix"
        width={200}
        height={200}
        className="size-[200px] bg-white p-2"
      />

      <div className="flex w-full max-w-md flex-col gap-2">
        <label className="text-[13px] font-semibold leading-[1.3] text-foreground" htmlFor="pix-copy-paste">
          Código copia e cola
        </label>
        <textarea
          id="pix-copy-paste"
          readOnly
          value={qrCodeCopyPaste}
          className="min-h-16 w-full resize-none rounded-md border border-border bg-background p-2 text-[13px] leading-[1.3] text-muted-foreground"
        />
        <Button
          type="button"
          onClick={handleCopy}
          aria-label="Copiar código Pix"
          className="h-11 bg-[var(--color-cta)] text-white hover:bg-[var(--color-cta)]/90"
        >
          {copied ? "Copiado!" : "Copiar código"}
        </Button>
      </div>

      <p
        className="text-[13px] font-semibold leading-[1.3]"
        style={{ color: isUnderTwoMinutes ? PENDING_AMBER : undefined }}
      >
        Expira em {formatCountdown(msRemaining)}
      </p>
    </div>
  );
}
