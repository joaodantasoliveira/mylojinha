"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { formatMoneyBRL } from "@/lib/format";

export function StickyCtaBar({
  title,
  imageUrl,
  priceCents,
  disabled,
  contentCtaRef,
  onAdd,
}: {
  title: string;
  imageUrl: string | null;
  priceCents: number;
  disabled: boolean;
  contentCtaRef: React.RefObject<HTMLElement | null>;
  onAdd: (mode: "cart" | "buy-now") => void;
}) {
  const [visible, setVisible] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const target = contentCtaRef.current;
    if (!target) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        setVisible(!entry?.isIntersecting);
      },
      { threshold: 0 },
    );
    observerRef.current.observe(target);

    return () => observerRef.current?.disconnect();
  }, [contentCtaRef]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center gap-3 border-t border-border bg-background px-4 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-secondary">
        {imageUrl ? (
          <Image src={imageUrl} alt={title} fill sizes="40px" className="object-cover" />
        ) : null}
      </div>
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold leading-[1.3] text-foreground">
        {formatMoneyBRL(priceCents)}
      </span>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAdd("cart")}
          className="min-h-11 rounded-md bg-[var(--color-cta)] px-3 text-[13px] font-semibold leading-[1.3] text-white disabled:opacity-50"
        >
          Adicionar ao carrinho
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAdd("buy-now")}
          className="min-h-11 rounded-md border border-[var(--color-cta)] px-3 text-[13px] font-semibold leading-[1.3] text-[var(--color-cta)] disabled:opacity-50"
        >
          Comprar agora
        </button>
      </div>
    </div>
  );
}
