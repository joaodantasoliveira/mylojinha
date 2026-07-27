import "server-only";
import { prisma } from "@/server/db/prisma";
import { isLowStock } from "@/lib/stock";
import type { Prisma } from "@prisma/client";

export interface StorefrontProductCard {
  id: string;
  slug: string;
  title: string;
  imageUrl: string | null;
  secondImageUrl: string | null;
  basePriceCents: number;
  compareAtPriceCents: number | null;
  isOutOfStock: boolean; // true if every variant has stock === 0
  isLowStock: boolean; // true if some variant with stock > 0 has stock <= lowStockThreshold
  lowestAvailableStock: number | null; // min stock across variants with stock > 0, for "Últimas N unidades" copy
}

export interface StorefrontProductDetail extends StorefrontProductCard {
  description: string | null;
  images: { id: string; url: string; altText: string | null; sortOrder: number; isCover: boolean; variantId: string | null }[];
  variants: { id: string; size: string | null; color: string | null; sku: string; priceCents: number | null; stock: number; lowStockThreshold: number }[];
  categoryIds: string[];
}

export interface ListStorefrontProductsParams {
  categorySlug?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  size?: string; // filters variants.size === value, only products with at least one matching variant
  collectionSlug?: string;
  sort?: "relevance" | "price_asc" | "price_desc" | "newest";
  limit?: number;
}

type ProductWithVariantsAndImages = Prisma.ProductGetPayload<{
  include: { variants: true; images: true };
}>;

function deriveImageUrl(images: { url: string; sortOrder: number; isCover: boolean }[]): string | null {
  if (images.length === 0) return null;
  const cover = images.find((img) => img.isCover);
  if (cover) return cover.url;
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  return sorted[0]?.url ?? null;
}

function deriveSecondImageUrl(images: { url: string; sortOrder: number; isCover: boolean }[]): string | null {
  if (images.length < 2) return null;
  const cover = images.find((img) => img.isCover);
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  const rest = cover ? sorted.filter((img) => img !== cover) : sorted.slice(1);
  return rest[0]?.url ?? null;
}

function deriveStockFields(variants: { stock: number; lowStockThreshold: number }[]): {
  isOutOfStock: boolean;
  isLowStock: boolean;
  lowestAvailableStock: number | null;
} {
  const isOutOfStock = variants.length > 0 && variants.every((v) => v.stock === 0);
  const availableVariants = variants.filter((v) => v.stock > 0);
  const isLow = availableVariants.some((v) => isLowStock(v));
  const lowestAvailableStock =
    availableVariants.length > 0 ? Math.min(...availableVariants.map((v) => v.stock)) : null;
  return { isOutOfStock, isLowStock: isLow, lowestAvailableStock };
}

function toCard(product: ProductWithVariantsAndImages): StorefrontProductCard {
  const { isOutOfStock, isLowStock: low, lowestAvailableStock } = deriveStockFields(product.variants);
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    imageUrl: deriveImageUrl(product.images),
    secondImageUrl: deriveSecondImageUrl(product.images),
    basePriceCents: product.basePriceCents,
    compareAtPriceCents: product.compareAtPriceCents,
    isOutOfStock,
    isLowStock: low,
    lowestAvailableStock,
  };
}

export async function listStorefrontProducts(
  params: ListStorefrontProductsParams,
): Promise<StorefrontProductCard[]> {
  const where: Prisma.ProductWhereInput = { status: "active" };

  if (params.categorySlug) {
    where.categories = { some: { category: { slug: params.categorySlug } } };
  }
  if (params.minPriceCents !== undefined || params.maxPriceCents !== undefined) {
    where.basePriceCents = {
      ...(params.minPriceCents !== undefined ? { gte: params.minPriceCents } : {}),
      ...(params.maxPriceCents !== undefined ? { lte: params.maxPriceCents } : {}),
    };
  }
  if (params.size) {
    where.variants = { some: { size: params.size } };
  }
  if (params.collectionSlug) {
    where.collections = { some: { collection: { slug: params.collectionSlug } } };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    params.sort === "price_asc"
      ? { basePriceCents: "asc" }
      : params.sort === "price_desc"
        ? { basePriceCents: "desc" }
        : { createdAt: "desc" }; // "newest" and "relevance"/default both fall back to createdAt desc — no real relevance signal exists yet

  const products = await prisma.product.findMany({
    where,
    orderBy,
    take: params.limit,
    include: { variants: true, images: true },
  });

  return products.map(toCard);
}

export async function getProductBySlug(slug: string): Promise<StorefrontProductDetail | null> {
  const product = await prisma.product.findFirst({
    where: { slug, status: "active" },
    include: {
      variants: true,
      images: { orderBy: { sortOrder: "asc" } },
      categories: { select: { categoryId: true } },
    },
  });

  if (!product) return null;

  const card = toCard(product);
  return {
    ...card,
    description: product.description,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText,
      sortOrder: img.sortOrder,
      isCover: img.isCover,
      variantId: img.variantId,
    })),
    variants: product.variants.map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      sku: v.sku,
      priceCents: v.priceCents,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
    })),
    categoryIds: product.categories.map((c) => c.categoryId),
  };
}

export async function getRelatedProducts(
  productId: string,
  categoryIds: string[],
  limit?: number,
): Promise<StorefrontProductCard[]> {
  if (categoryIds.length === 0) return [];

  const products = await prisma.product.findMany({
    where: {
      status: "active",
      id: { not: productId },
      categories: { some: { categoryId: { in: categoryIds } } },
    },
    take: limit ?? 8,
    include: { variants: true, images: true },
  });

  return products.map(toCard);
}
