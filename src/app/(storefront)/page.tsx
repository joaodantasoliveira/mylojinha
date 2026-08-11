import {
  getActiveBanners,
  listStorefrontCategories,
  listAvailableSizes,
  getHomeSectionsData,
} from "@/server/storefront/home";
import { getHomeLayout } from "@/server/theme/home-layout";
import { listStorefrontProducts, type ListStorefrontProductsParams } from "@/server/storefront/products";
import { SortDropdown } from "@/components/storefront/sort-dropdown";
import { getActiveThemeComponents } from "@/server/theme/get-active-theme-components";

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

  const theme = await getActiveThemeComponents();

  const [banners, categories, sizes, products, sections] = await Promise.all([
    getActiveBanners(3),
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

  const spotlightSection = sections.find((s) => s.type === "destaque" && s.products.length > 0);
  const remainingSections = spotlightSection
    ? sections.filter((s) => s.id !== spotlightSection.id)
    : sections;

  return (
    <div className="flex flex-col">
      <theme.HomeHero banners={banners} spotlightSection={spotlightSection} />

      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-6 lg:flex-row lg:gap-8 lg:px-8">
        <theme.FilterPanel categories={categories} sizes={sizes} />

        <div className="flex flex-1 flex-col gap-4">
          <div className="sticky top-16 z-10 flex items-center justify-end gap-4 bg-background py-2">
            <SortDropdown />
          </div>

          <theme.ProductGrid products={products} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1280px] px-4 lg:px-8">
        <theme.HomeSections sections={remainingSections} />
      </div>
    </div>
  );
}
