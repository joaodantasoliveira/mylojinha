import "server-only";
import {
  getProductBySlug,
  getRelatedProducts,
  type StorefrontProductDetail,
  type StorefrontProductCard,
} from "@/server/storefront/products";

export interface PdpData {
  product: StorefrontProductDetail;
  relatedProducts: StorefrontProductCard[];
}

/**
 * Thin orchestration layer for the PDP route: resolves the product by slug
 * (null on missing/inactive, letting the page call notFound()) and fetches
 * related products from the same categories, capped at 8 (T-03-09
 * mitigation — never an unbounded related-products query).
 */
export async function getPdpData(slug: string): Promise<PdpData | null> {
  const product = await getProductBySlug(slug);
  if (!product) return null;
  const relatedProducts = await getRelatedProducts(product.id, product.categoryIds, 8);
  return { product, relatedProducts };
}
