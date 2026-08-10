import "server-only";
import { prisma } from "@/server/db/prisma";
import { getBanners } from "@/server/theme/banners";
import type { BannerInput } from "@/lib/validations/banner";
import type { HomeSectionInput, HomeSectionType } from "@/lib/validations/home-layout";
import { listStorefrontProducts, type StorefrontProductCard } from "@/server/storefront/products";

/**
 * Home-page-specific data aggregation, layered on top of the Phase 2 theme
 * Server Actions (getBanners/getHomeLayout) and the Phase 03-01 product
 * read-query layer. Never fabricates content: an inactive/missing banner
 * renders nothing, an empty section is omitted, "Ofertas" is only shown
 * when a real discount exists.
 */

export async function getActiveBanner(): Promise<BannerInput | null> {
  const banners = await getBanners();
  const now = new Date();
  const active = banners
    .filter((banner) => {
      const startsOk = !banner.startsAt || new Date(banner.startsAt) <= now;
      const endsOk = !banner.endsAt || new Date(banner.endsAt) >= now;
      return startsOk && endsOk;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return active[0] ?? null;
}

export async function listStorefrontCategories(): Promise<
  { id: string; name: string; slug: string; parentId: string | null; productCount: number }[]
> {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, parentId: true, _count: { select: { products: true } } },
  });
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parentId,
    productCount: c._count.products,
  }));
}

/**
 * Additive sibling of getActiveBanner() — returns up to `limit` real,
 * currently-active banners ordered by sortOrder for presets that need
 * more than one hero block (Boutique Confiança, Loja Completa). Never
 * fabricates content: missing slots are simply omitted.
 * getActiveBanner() itself is untouched — same filter/sort logic, reused.
 */
export async function getActiveBanners(limit = 3): Promise<BannerInput[]> {
  const banners = await getBanners();
  const now = new Date();
  return banners
    .filter((b) => (!b.startsAt || new Date(b.startsAt) <= now) && (!b.endsAt || new Date(b.endsAt) >= now))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, limit);
}

export async function listAvailableSizes(): Promise<string[]> {
  const variants = await prisma.productVariant.findMany({
    where: { size: { not: null } },
    select: { size: true },
    distinct: ["size"],
  });
  return variants
    .map((v) => v.size)
    .filter((size): size is string => Boolean(size))
    .sort();
}

export interface HomeSectionData {
  id: string;
  type: HomeSectionType;
  title: string;
  products: StorefrontProductCard[];
}

/**
 * Resolves real product data for each admin-ordered section using
 * documented, non-fabricated per-type defaults (the admin composer,
 * Phase 2 plan 02-10, does not yet capture per-section content config —
 * every section's `config` is currently `{}` in the live database).
 */
export async function getHomeSectionsData(sections: HomeSectionInput[]): Promise<HomeSectionData[]> {
  const resolved = await Promise.all(
    sections.map(async (section): Promise<HomeSectionData | null> => {
      switch (section.type) {
        case "grid": {
          const products = await listStorefrontProducts({ sort: "newest", limit: 8 });
          return { id: section.id, type: section.type, title: "Mais vendidos", products };
        }
        case "carousel": {
          const products = await listStorefrontProducts({ sort: "newest", limit: 12 });
          return { id: section.id, type: section.type, title: "Lançamentos", products };
        }
        case "destaque": {
          const candidates = await listStorefrontProducts({ sort: "relevance", limit: 8 });
          const products = candidates.filter((p) => p.compareAtPriceCents !== null);
          if (products.length === 0) return null;
          return { id: section.id, type: section.type, title: "Ofertas", products };
        }
        case "prova_social": {
          return { id: section.id, type: section.type, title: "Prova social", products: [] };
        }
        default:
          return null;
      }
    }),
  );

  return resolved.filter((section): section is HomeSectionData => {
    if (section === null) return false;
    if (section.type === "prova_social") return true;
    return section.products.length > 0;
  });
}
