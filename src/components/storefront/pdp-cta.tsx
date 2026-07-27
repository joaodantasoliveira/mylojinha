"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatMoneyBRL } from "@/lib/format";
import { useCartStore } from "@/store/cart-store";
import { VariantSelector, resolveVariant } from "@/components/storefront/variant-selector";
import { StickyCtaBar } from "@/components/storefront/sticky-cta-bar";
import type { StorefrontProductDetail } from "@/server/storefront/products";
import { trackAddToCart, trackViewContent } from "@/lib/pixels/pixel-events";
import SizeGuideModal from "@/components/storefront/size-guide-modal";
import { PaymentTrustLine } from "@/components/storefront/payment-trust-line";

type Variant = StorefrontProductDetail["variants"][number];
type Mode = "cart" | "buy-now";

/**
 * Single client island composing the variant selector, in-content CTA pair,
 * and the mobile sticky CTA bar (which needs a ref to the in-content CTA
 * block via IntersectionObserver) — all sharing one handleAdd/selectedVariant
 * state rather than wiring a ref manually across two separate islands.
 */
export function PdpInteractive({ product }: { product: StorefrontProductDetail }) {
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

  const priceBlock = (
    <div className="flex flex-col">
      {product.compareAtPriceCents !== null && (
        <span className="text-base leading-[1.5] text-muted-foreground line-through">
          {formatMoneyBRL(product.compareAtPriceCents)}
        </span>
      )}
      <span className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-[var(--color-cta)]">
        {formatMoneyBRL(activePriceCents)}
      </span>
    </div>
  );

  if (product.isOutOfStock) {
    return (
      <div ref={contentCtaRef} className="flex flex-col gap-4">
        <h1 className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-foreground">{product.title}</h1>
        {priceBlock}
        <button
          type="button"
          disabled
          className="min-h-11 w-full rounded-md bg-muted text-base leading-[1.5] font-semibold text-muted-foreground"
        >
          Produto esgotado
        </button>
      </div>
    );
  }

  return (
    <>
      <div ref={contentCtaRef} className="flex flex-col gap-4">
        <h1 className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-foreground">{product.title}</h1>
        {priceBlock}
        <VariantSelector
          variants={product.variants}
          onVariantChange={setSelectedVariant}
          showValidation={attemptedSubmit}
        />
        <SizeGuideModal />
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => handleAdd("cart")}
            className="min-h-11 w-full rounded-md bg-[var(--color-cta)] text-base leading-[1.5] font-semibold text-white"
          >
            Adicionar ao carrinho
          </button>
          <button
            type="button"
            onClick={() => handleAdd("buy-now")}
            className="min-h-11 w-full rounded-md border border-[var(--color-cta)] text-base leading-[1.5] font-semibold text-[var(--color-cta)]"
          >
            Comprar agora
          </button>
        </div>
        <PaymentTrustLine />
      </div>

      <StickyCtaBar
        title={product.title}
        imageUrl={product.imageUrl}
        priceCents={activePriceCents}
        disabled={false}
        contentCtaRef={contentCtaRef}
        onAdd={handleAdd}
      />
    </>
  );
}
