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
      <div className="relative aspect-square overflow-hidden rounded-lg bg-secondary">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.title}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover"
            priority={priority}
          />
        ) : null}
        {showLowStockBadge && (
          <span className="absolute left-2 top-2 rounded-full bg-[var(--color-cta)] px-2 py-0.5 text-[13px] font-semibold leading-[1.3] text-white">
            Últimas {product.lowestAvailableStock} unidades
          </span>
        )}
      </div>
      <p className="line-clamp-1 text-[22px] font-semibold leading-[1.2] text-foreground">
        {product.title}
      </p>
      <div className="flex flex-col">
        {product.compareAtPriceCents !== null && (
          <span className="text-base leading-[1.5] text-muted-foreground line-through">
            {formatMoneyBRL(product.compareAtPriceCents)}
          </span>
        )}
        <span className="text-[22px] font-semibold leading-[1.2] text-foreground">
          {formatMoneyBRL(product.basePriceCents)}
        </span>
      </div>
    </Link>
  );
}
