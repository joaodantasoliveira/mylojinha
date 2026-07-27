"use client";

import { formatMoneyBRL } from "@/lib/format";

export function FreeShippingBar({
  thresholdCents,
  subtotalCents,
}: {
  thresholdCents: number | null;
  subtotalCents: number;
}) {
  if (thresholdCents === null) return null;

  const met = subtotalCents >= thresholdCents;
  const percent = Math.min(100, (subtotalCents / thresholdCents) * 100);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold leading-[1.3] text-foreground">
        {met
          ? "Você ganhou frete grátis!"
          : `Faltam ${formatMoneyBRL(thresholdCents - subtotalCents)} para o frete grátis`}
      </span>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${percent}%`,
            backgroundColor: met ? "#16a34a" : "var(--color-cta)",
          }}
        />
      </div>
    </div>
  );
}
