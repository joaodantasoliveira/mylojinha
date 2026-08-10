"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCartStore, cartItemCount } from "@/store/cart-store";
import type { ThemeHeaderProps } from "../types";

export function Header({ logoUrl }: ThemeHeaderProps) {
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const count = cartItemCount(items);

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background px-4 md:px-6">
      <Link href="/" className="text-[22px] font-semibold leading-[1.2] text-foreground">
        {logoUrl ? (
          <Image src={logoUrl} alt="Minha Loja" width={120} height={32} className="h-8 w-auto" />
        ) : (
          "Minha Loja"
        )}
      </Link>
      <Button
        variant="ghost"
        size="icon"
        className="relative size-11"
        aria-label="Abrir carrinho"
        onClick={openDrawer}
      >
        <ShoppingBag className="size-5" />
        {count > 0 && (
          <Badge className="absolute -right-1 -top-1 h-5 min-w-5 justify-center rounded-full bg-[var(--color-cta)] px-1 text-[11px] text-white">
            {count}
          </Badge>
        )}
      </Button>
    </header>
  );
}
