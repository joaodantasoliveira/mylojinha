import { ProductCard } from "@/components/storefront/product-card";
import type { StorefrontProductCard } from "@/server/storefront/products";

export function RelatedProducts({ products }: { products: StorefrontProductCard[] }) {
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
