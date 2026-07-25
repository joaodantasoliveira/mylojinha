import {
  getActiveBanner,
  listStorefrontCategories,
  listAvailableSizes,
  getHomeSectionsData,
} from "@/server/storefront/home";
import { getHomeLayout } from "@/server/theme/home-layout";
import { listStorefrontProducts, type ListStorefrontProductsParams } from "@/server/storefront/products";
import { Banner } from "@/components/storefront/banner";
import { ProductGrid } from "@/components/storefront/product-grid";
import { FilterSheet } from "@/components/storefront/filter-sheet";
import { SortDropdown } from "@/components/storefront/sort-dropdown";
import { HomeSections } from "@/components/storefront/home-sections";

function toCents(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const reais = Number(value);
  if (!Number.isFinite(reais)) return undefined;
  return Math.round(reais * 100);
}

const SORT_VALUES = ["relevance", "price_asc", "price_desc", "newest"] as const;

function toSort(value: string | undefined): ListStorefrontProductsParams["sort"] {
  return (SORT_VALUES as readonly string[]).includes(value ?? "")
    ? (value as ListStorefrontProductsParams["sort"])
    : undefined;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    size?: string;
    sort?: string;
  }>;
}) {
  const { category, minPrice, maxPrice, size, sort } = await searchParams;

  const minPriceCents = toCents(minPrice);
  const maxPriceCents = toCents(maxPrice);
  const sortParam = toSort(sort);

  const [banner, categories, sizes, products, sections] = await Promise.all([
    getActiveBanner(),
    listStorefrontCategories(),
    listAvailableSizes(),
    listStorefrontProducts({
      categorySlug: category,
      minPriceCents,
      maxPriceCents,
      size,
      sort: sortParam,
      limit: 24,
    }),
    getHomeLayout().then(getHomeSectionsData),
  ]);

  return (
    <div className="flex flex-col">
      <Banner banner={banner} />

      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-6 lg:flex-row lg:gap-8 lg:px-8">
        <FilterSheet categories={categories} sizes={sizes} />

        <div className="flex flex-1 flex-col gap-4">
          <div className="sticky top-16 z-10 flex items-center justify-end gap-4 bg-background py-2">
            <SortDropdown />
          </div>

          <ProductGrid products={products} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1280px] px-4 lg:px-8">
        <HomeSections sections={sections} />
      </div>
    </div>
  );
}
