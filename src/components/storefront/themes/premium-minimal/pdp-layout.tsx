"use client";

import { formatMoneyBRL } from "@/lib/format";
import { usePdpAddToCart } from "@/components/storefront/use-pdp-add-to-cart";
import { VariantSelector } from "@/components/storefront/variant-selector";
import { StickyCtaBar } from "@/components/storefront/sticky-cta-bar";
import SizeGuideModal from "@/components/storefront/size-guide-modal";
import { PaymentTrustLine } from "@/components/storefront/payment-trust-line";
import { Gallery } from "@/components/storefront/gallery";
import { ProductCard } from "./product-card";
import type { ThemePdpLayoutProps } from "../types";

function RelatedProducts({ products }: { products: ThemePdpLayoutProps["relatedProducts"] }) {
  if (products.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-serif text-[22px] font-semibold leading-[1.2] text-foreground">Produtos relacionados</h2>
      <div className="flex snap-x gap-4 overflow-x-auto">
        {products.map((product) => (
          <div key={product.id} className="w-[70%] shrink-0 snap-start sm:w-[45%] lg:w-[22%]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function PdpLayout({ product, relatedProducts }: ThemePdpLayoutProps) {
  const { setSelectedVariant, attemptedSubmit, activePriceCents, handleAdd, contentCtaRef } =
    usePdpAddToCart(product);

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

  const interactiveBlock = product.isOutOfStock ? (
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
  ) : (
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

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-8 lg:px-8">
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[55%_45%] lg:gap-8">
        <Gallery images={product.images} title={product.title} />
        <div className="lg:sticky lg:top-20 lg:self-start">{interactiveBlock}</div>
      </div>
      {product.description && (
        <div className="text-base leading-[1.5] text-foreground" dangerouslySetInnerHTML={{ __html: product.description }} />
      )}
      <RelatedProducts products={relatedProducts} />
    </div>
  );
}
