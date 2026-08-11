"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import type { StorefrontProductDetail } from "@/server/storefront/products";
import { trackAddToCart, trackViewContent } from "@/lib/pixels/pixel-events";

type Variant = StorefrontProductDetail["variants"][number];
type Mode = "cart" | "buy-now";

/**
 * Headless hook containing ALL variant-selection/add-to-cart/buy-now/pixel-tracking
 * logic currently fused inside pdp-cta.tsx's PdpInteractive component — extracted so
 * every preset's PdpLayout can share the exact same cart/pixel/checkout-routing logic
 * without duplicating it 5x.
 */
export function usePdpAddToCart(product: StorefrontProductDetail) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const openDrawer = useCartStore((state) => state.openDrawer);

  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const contentCtaRef = useRef<HTMLDivElement>(null);

  const hasVariants = product.variants.length > 0;
  const activePriceCents = selectedVariant?.priceCents ?? product.basePriceCents;

  useEffect(() => {
    trackViewContent({ id: product.id, title: product.title, priceCents: product.basePriceCents });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  function handleAdd(mode: Mode) {
    if (hasVariants && !selectedVariant) {
      setAttemptedSubmit(true);
      return;
    }

    if (selectedVariant && selectedVariant.stock === 0) {
      toast.error(`Quantidade indisponível. Restam apenas ${selectedVariant.stock} unidades deste item.`);
      return;
    }

    addItem({
      id: selectedVariant?.id ?? product.id,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      variantLabel: selectedVariant
        ? [selectedVariant.size, selectedVariant.color].filter(Boolean).join(" / ") || null
        : null,
      imageUrl: product.imageUrl,
      unitPriceCents: selectedVariant?.priceCents ?? product.basePriceCents,
      maxStock: selectedVariant?.stock ?? 0,
    });
    trackAddToCart({
      id: selectedVariant?.id ?? product.id,
      title: product.title,
      priceCents: selectedVariant?.priceCents ?? product.basePriceCents,
      quantity: 1,
    });
    toast.success(`${product.title} adicionado ao carrinho`);

    if (mode === "cart") {
      if (typeof window !== "undefined" && window.innerWidth >= 1024) {
        openDrawer();
      }
    } else {
      router.push("/checkout");
    }
  }

  return { selectedVariant, setSelectedVariant, attemptedSubmit, activePriceCents, hasVariants, handleAdd, contentCtaRef };
}
