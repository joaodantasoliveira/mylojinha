"use client";

import { useState } from "react";
import { isLowStock } from "@/lib/stock";

export interface SelectableVariant {
  id: string;
  size: string | null;
  color: string | null;
  stock: number;
  lowStockThreshold: number;
}

/**
 * Pure resolution logic, extracted so it's testable without rendering.
 * Returns the single variant matching the given (size, color) combination,
 * including a stock === 0 variant (so the caller can render it disabled /
 * "Esgotado"), or null if the combination doesn't resolve to exactly one
 * variant (e.g. one axis still unselected).
 */
export function resolveVariant(
  variants: SelectableVariant[],
  size: string | null,
  color: string | null,
): SelectableVariant | null {
  return variants.find((v) => v.size === size && v.color === color) ?? null;
}

function distinctValues(values: (string | null)[]): string[] {
  return Array.from(new Set(values.filter((v): v is string => v !== null)));
}

export function VariantSelector({
  variants,
  onVariantChange,
  showValidation,
}: {
  variants: SelectableVariant[];
  onVariantChange: (variant: SelectableVariant | null) => void;
  showValidation: boolean;
}) {
  const sizes = distinctValues(variants.map((v) => v.size));
  const colors = distinctValues(variants.map((v) => v.color));
  const hasSizeAxis = sizes.length > 0;
  const hasColorAxis = colors.length > 0;

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  function emitChange(size: string | null, color: string | null) {
    const variant = resolveVariant(variants, size, color);
    onVariantChange(variant);
  }

  function handleSelectSize(size: string) {
    const next = selectedSize === size ? null : size;
    setSelectedSize(next);
    emitChange(next, selectedColor);
  }

  function handleSelectColor(color: string) {
    const next = selectedColor === color ? null : color;
    setSelectedColor(next);
    emitChange(selectedSize, next);
  }

  const activeVariant = resolveVariant(variants, selectedSize, selectedColor);
  const activeIsLowStock = activeVariant !== null && activeVariant.stock > 0 && isLowStock(activeVariant);

  const missingSize = hasSizeAxis && selectedSize === null;
  const missingColor = hasColorAxis && selectedColor === null;

  return (
    <div className="flex flex-col gap-4">
      {hasSizeAxis && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold leading-[1.3] text-foreground">Tamanho</span>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const matched = resolveVariant(variants, size, hasColorAxis ? selectedColor : null);
              const isOutOfStock = matched !== null && matched.stock === 0;
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleSelectSize(size)}
                  className={`flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-base leading-[1.5] ${
                    isSelected ? "ring-2 ring-[var(--color-cta)]" : "border-border"
                  } ${isOutOfStock ? "text-muted-foreground line-through" : "text-foreground"}`}
                >
                  {size}
                  {isOutOfStock && <span className="sr-only"> Esgotado</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasColorAxis && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold leading-[1.3] text-foreground">Cor</span>
          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const matched = resolveVariant(variants, hasSizeAxis ? selectedSize : null, color);
              const isOutOfStock = matched !== null && matched.stock === 0;
              const isSelected = selectedColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleSelectColor(color)}
                  className={`flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-base leading-[1.5] ${
                    isSelected ? "ring-2 ring-[var(--color-cta)]" : "border-border"
                  } ${isOutOfStock ? "text-muted-foreground line-through" : "text-foreground"}`}
                >
                  {color}
                  {isOutOfStock && <span className="sr-only"> Esgotado</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeVariant !== null && activeVariant.stock === 0 && (
        <p className="text-[13px] font-semibold leading-[1.3] text-destructive">Esgotado</p>
      )}
      {activeIsLowStock && (
        <p className="text-[13px] font-semibold leading-[1.3] text-[var(--color-cta)]">
          Últimas {activeVariant?.stock} unidades
        </p>
      )}

      {showValidation && missingSize && (
        <p className="text-[13px] font-semibold leading-[1.3] text-destructive">Selecione um tamanho</p>
      )}
      {showValidation && missingColor && (
        <p className="text-[13px] font-semibold leading-[1.3] text-destructive">Selecione uma cor</p>
      )}
    </div>
  );
}
