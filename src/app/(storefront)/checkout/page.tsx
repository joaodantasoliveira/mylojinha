// STUB — Phase 4 replaces this with the real multi-step checkout (identificação → entrega → pagamento). Do not add payment/order-creation logic here.
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { formatMoneyBRL } from "@/lib/format";
import { useCartStore, cartSubtotalCents } from "@/store/cart-store";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const subtotalCents = cartSubtotalCents(items);

  useEffect(() => {
    if (items.length === 0) {
      router.replace("/carrinho");
    }
  }, [items.length, router]);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6 lg:py-12">
      <h1 className="mb-6 text-[22px] font-semibold leading-[1.2] text-foreground">Revisar pedido</h1>

      <div className="divide-y divide-border rounded-lg border border-border">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-3 p-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-secondary">
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt={item.title} fill sizes="64px" className="object-cover" />
              ) : null}
            </div>
            <div className="flex flex-1 flex-col">
              <span className="line-clamp-1 text-base leading-[1.5] font-semibold text-foreground">
                {item.title}
              </span>
              {item.variantLabel && (
                <span className="text-[13px] leading-[1.3] text-muted-foreground">{item.variantLabel}</span>
              )}
              <span className="text-[13px] leading-[1.3] text-muted-foreground">
                Qtd: {item.quantity}
              </span>
            </div>
            <span className="text-base leading-[1.5] font-semibold text-foreground">
              {formatMoneyBRL(item.unitPriceCents * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-[22px] font-semibold leading-[1.2] text-foreground">Subtotal</span>
        <span className="text-[22px] font-semibold leading-[1.2] text-foreground">
          {formatMoneyBRL(subtotalCents)}
        </span>
      </div>

      <button
        type="button"
        disabled
        className="mt-6 w-full rounded-md bg-muted py-2 text-base leading-[1.5] font-semibold text-muted-foreground"
      >
        Finalizar compra
      </button>
      <p className="mt-2 text-center text-base leading-[1.5] text-muted-foreground">
        Checkout completo disponível em breve.
      </p>
    </div>
  );
}
