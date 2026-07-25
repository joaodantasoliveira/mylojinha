"use client";

import type { CSSProperties } from "react";
import Image from "next/image";

interface ThemePreviewProps {
  primaryColor: string;
  secondaryColor: string;
  ctaColor: string;
  fontFamily: string;
  logoUrl?: string;
}

/**
 * Live preview pane rendering the storefront's OWN CSS-variable namespace
 * (--color-primary/--color-secondary/--color-cta), scoped locally via an
 * inline style on this container only. This must never reference the
 * admin shell's own accent/focus-ring variables (UI-SPEC Scope Note) — the
 * admin chrome stays neutral/blue-600 regardless of what is previewed
 * here.
 */
export function ThemePreview({
  primaryColor,
  secondaryColor,
  ctaColor,
  fontFamily,
  logoUrl,
}: ThemePreviewProps) {
  const previewStyle = {
    "--color-primary": primaryColor,
    "--color-secondary": secondaryColor,
    "--color-cta": ctaColor,
  } as CSSProperties;

  return (
    <div
      style={previewStyle}
      className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--muted)] p-6"
    >
      <span className="text-[12px] font-semibold text-muted-foreground">Pré-visualização</span>

      <div className="flex items-center gap-2 rounded-md bg-[var(--color-primary)] px-3 py-2">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt="Logo da loja"
            width={28}
            height={28}
            className="rounded-sm object-contain"
            unoptimized
          />
        ) : (
          <div className="h-7 w-7 rounded-sm bg-white/20" />
        )}
        <span className="text-[14px] font-semibold text-white">Minha Loja</span>
      </div>

      <div
        className="flex max-w-xs flex-col gap-2 rounded-lg bg-white p-3 shadow-sm"
        style={{ fontFamily }}
      >
        <div className="aspect-square w-full rounded-md bg-[var(--color-secondary)]/20" />
        <span className="text-[14px] font-medium text-[var(--color-secondary)]">
          Produto exemplo
        </span>
        <span className="text-[16px] font-semibold">R$ 129,90</span>
        <button
          type="button"
          className="rounded-md bg-[var(--color-cta)] px-3 py-2 text-[14px] font-semibold text-white"
        >
          Adicionar ao carrinho
        </button>
      </div>
    </div>
  );
}
