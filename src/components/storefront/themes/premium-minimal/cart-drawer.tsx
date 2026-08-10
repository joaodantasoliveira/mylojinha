"use client";

import Link from "next/link";
import { formatMoneyBRL } from "@/lib/format";
import { useCartStore, cartSubtotalCents } from "@/store/cart-store";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { CartLineItem } from "@/components/storefront/cart-line-item";
import { FreeShippingBar } from "@/components/storefront/free-shipping-bar";
import { PaymentTrustLine } from "@/components/storefront/payment-trust-line";
import type { ThemeCartDrawerProps } from "../types";

export function CartDrawer({ freeShippingThresholdCents }: ThemeCartDrawerProps) {
  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const subtotalCents = cartSubtotalCents(items);

  return (
    <Sheet open={isDrawerOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <SheetContent side="right" className="w-full sm:w-[400px]">
        <div className="flex h-full flex-col p-4">
          <h2 className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">Carrinho</h2>

          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <h3 className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">
                Seu carrinho está vazio
              </h3>
              <p className="text-base leading-[1.5] text-muted-foreground">
                Adicione produtos para vê-los aqui.
              </p>
              <Link
                href="/"
                onClick={closeDrawer}
                className="mt-2 rounded-md bg-[var(--color-cta)] px-4 py-2 text-base leading-[1.5] font-semibold text-white"
              >
                Ver produtos
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-3">
                <FreeShippingBar thresholdCents={freeShippingThresholdCents} subtotalCents={subtotalCents} />
              </div>

              <div className="mt-2 flex-1 divide-y divide-border overflow-y-auto">
                {items.map((item) => (
                  <CartLineItem key={item.id} item={item} />
                ))}
              </div>

              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">Subtotal</span>
                  <span className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">
                    {formatMoneyBRL(subtotalCents)}
                  </span>
                </div>
                <Link
                  href="/carrinho"
                  onClick={closeDrawer}
                  className="w-full rounded-md border border-border py-2 text-center text-base leading-[1.5] font-semibold text-foreground"
                >
                  Ver carrinho
                </Link>
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className="w-full rounded-md bg-[var(--color-cta)] py-2 text-center text-base leading-[1.5] font-semibold text-white"
                >
                  Finalizar compra
                </Link>
                <PaymentTrustLine />
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
