"use client";

import Link from "next/link";
import { formatMoneyBRL } from "@/lib/format";
import { useCartStore, cartSubtotalCents } from "@/store/cart-store";
import { CartLineItem } from "@/components/storefront/cart-line-item";
import { FreeShippingBar } from "@/components/storefront/free-shipping-bar";
import { PaymentTrustLine } from "@/components/storefront/payment-trust-line";
import type { ThemeCartPageBodyProps } from "../types";

export function CartPageBody({ freeShippingThresholdCents }: ThemeCartPageBodyProps) {
  const items = useCartStore((s) => s.items);
  const subtotalCents = cartSubtotalCents(items);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <h2 className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">
          Seu carrinho está vazio
        </h2>
        <p className="text-base leading-[1.5] text-muted-foreground">
          Adicione produtos para vê-los aqui.
        </p>
        <Link
          href="/"
          className="mt-2 rounded-md bg-[var(--color-cta)] px-4 py-2 text-base leading-[1.5] font-semibold text-white"
        >
          Ver produtos
        </Link>
      </div>
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-8">
      <div className="divide-y divide-border">
        <div className="pb-4">
          <FreeShippingBar thresholdCents={freeShippingThresholdCents} subtotalCents={subtotalCents} />
        </div>
        {items.map((item) => (
          <CartLineItem key={item.id} item={item} />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-lg border border-border p-4 lg:sticky lg:top-20 lg:mt-0 lg:self-start">
        <div className="flex items-center justify-between">
          <span className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">Subtotal</span>
          <span className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">
            {formatMoneyBRL(subtotalCents)}
          </span>
        </div>
        <Link
          href="/"
          className="w-full rounded-md border border-border py-2 text-center text-base leading-[1.5] font-semibold text-foreground"
        >
          Continuar comprando
        </Link>
        <Link
          href="/checkout"
          className="w-full rounded-md bg-[var(--color-cta)] py-2 text-center text-base leading-[1.5] font-semibold text-white"
        >
          Finalizar compra
        </Link>
        <PaymentTrustLine />
      </div>
    </div>
  );
}
