import Link from "next/link";
import Image from "next/image";
import { formatMoneyBRL } from "@/lib/format";
import type { StorefrontProductCard } from "@/server/storefront/products";

export function ProductCard({
  product,
  priority,
}: {
  product: StorefrontProductCard;
  priority?: boolean;
}) {
  const showLowStockBadge = product.isLowStock && !product.isOutOfStock;

  return (
    <Link
      href={`/produto/${product.slug}`}
      className="group flex flex-col gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="sr-only">Ver produto</span>
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-secondary">
        {product.imageUrl ? (
          <div className="absolute inset-0 lg:transition-transform lg:duration-300 lg:ease-out lg:group-hover:scale-105 motion-reduce:lg:transition-none motion-reduce:lg:group-hover:scale-100">
            <Image
              src={product.imageUrl}
              alt={product.title}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className="object-cover lg:transition-opacity lg:duration-200 lg:ease-in-out lg:group-hover:opacity-0"
              priority={priority}
            />
            {product.secondImageUrl && (
              <Image
                src={product.secondImageUrl}
                alt=""
                aria-hidden="true"
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="absolute inset-0 hidden object-cover opacity-0 transition-opacity duration-200 ease-in-out lg:block lg:group-hover:opacity-100"
              />
            )}
          </div>
        ) : null}
        {showLowStockBadge && (
          <span className="absolute left-2 top-2 rounded-full bg-[var(--color-cta)] px-2 py-0.5 text-[13px] font-semibold leading-[1.3] text-white">
            Últimas {product.lowestAvailableStock} unidades
          </span>
        )}
      </div>
      <p className="line-clamp-1 text-[22px] font-serif font-semibold leading-[1.2] text-foreground">
        {product.title}
      </p>
      <div className="flex flex-col">
        {product.compareAtPriceCents !== null && (
          <span className="text-base leading-[1.5] text-muted-foreground line-through">
            {formatMoneyBRL(product.compareAtPriceCents)}
          </span>
        )}
        <span className="text-[22px] font-serif font-semibold leading-[1.2] text-foreground">
          {formatMoneyBRL(product.basePriceCents)}
        </span>
      </div>
    </Link>
  );
}
