import Link from "next/link";
import { ProductCard } from "@/components/storefront/product-card";
import type { StorefrontProductCard } from "@/server/storefront/products";

export function ProductGrid({ products }: { products: StorefrontProductCard[] }) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <p className="text-[22px] font-serif font-semibold leading-[1.2] text-foreground">
          Nenhum produto encontrado
        </p>
        <p className="text-base leading-[1.5] text-muted-foreground">
          Tente ajustar os filtros ou buscar por outro termo.
        </p>
        <Link
          href="/"
          className="mt-2 text-[13px] font-semibold leading-[1.3] text-[var(--color-cta)]"
        >
          Limpar filtros
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 4} />
      ))}
    </div>
  );
}
