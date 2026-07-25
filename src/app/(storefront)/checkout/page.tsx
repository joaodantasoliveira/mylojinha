"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart-store";

/**
 * /checkout entry point — replaces the Phase 3 stub entirely. Cart state is
 * client-only (Zustand+localStorage), so this redirect must run client-side:
 * empty cart -> /carrinho, otherwise -> the first real wizard step,
 * /checkout/identificacao (CHK-01).
 */
export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);

  useEffect(() => {
    if (items.length === 0) {
      router.replace("/carrinho");
    } else {
      router.replace("/checkout/identificacao");
    }
  }, [items.length, router]);

  return null;
}
