"use client";

import Link from "next/link";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatMoneyBRL } from "@/lib/format";
import { useCartStore, type CartItem } from "@/store/cart-store";
import { QuantityStepper } from "@/components/storefront/quantity-stepper";

export function CartLineItem({ item }: { item: CartItem }) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const addItem = useCartStore((s) => s.addItem);

  function handleRemove() {
    const removed = item;
    removeItem(item.id);
    toast("Item removido", {
      action: {
        label: "Desfazer",
        onClick: () => addItem({ ...removed }),
      },
    });
  }

  return (
    <div className="flex gap-3 py-4">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-secondary">
        {item.imageUrl ? (
          <Image src={item.imageUrl} alt={item.title} fill sizes="64px" className="object-cover" />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <Link
          href={`/produto/${item.slug}`}
          className="line-clamp-1 font-serif text-[22px] font-semibold leading-[1.2] text-foreground"
        >
          {item.title}
        </Link>
        {item.variantLabel && (
          <span className="text-[13px] font-semibold leading-[1.3] text-muted-foreground">
            {item.variantLabel}
          </span>
        )}
        <div className="mt-1 flex items-center justify-between gap-2">
          <QuantityStepper
            quantity={item.quantity}
            max={item.maxStock}
            onChange={(q) => updateQuantity(item.id, q)}
          />
          <span className="text-base leading-[1.5] font-semibold text-foreground">
            {formatMoneyBRL(item.unitPriceCents * item.quantity)}
          </span>
        </div>
      </div>
      <button
        type="button"
        aria-label="Remover item do carrinho"
        onClick={handleRemove}
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}
