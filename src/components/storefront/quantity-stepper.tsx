"use client";

import { Minus, Plus } from "lucide-react";

export function QuantityStepper({
  quantity,
  max,
  onChange,
}: {
  quantity: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Diminuir quantidade"
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
        className="flex size-11 items-center justify-center rounded-md border border-border text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        <Minus className="size-4" />
      </button>
      <span className="min-w-8 text-center text-base leading-[1.5] text-foreground" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        aria-label="Aumentar quantidade"
        disabled={quantity >= max}
        onClick={() => onChange(quantity + 1)}
        className="flex size-11 items-center justify-center rounded-md border border-border text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
