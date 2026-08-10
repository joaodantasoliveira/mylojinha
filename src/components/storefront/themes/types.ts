import type { ComponentType } from "react";
import type { StorefrontProductCard, StorefrontProductDetail } from "@/server/storefront/products";
import type { BannerInput } from "@/lib/validations/banner";
import type { HomeSectionData } from "@/server/storefront/home";
import type { InstallmentSummary } from "@/server/storefront/installments";

export interface ThemeHeaderProps {
  logoUrl: string | null;
}
export interface ThemeAnnouncementStripProps {
  slots: string[]; // pre-built by the shared buildAnnouncementSlots() helper — never assembled per-theme
}
export interface ThemeHomeHeroProps {
  banners: BannerInput[]; // ordered by sortOrder, 0-3 items, empty array = render nothing (never fabricate)
  spotlightSection?: HomeSectionData; // the "destaque" home section (real discounted products), for presets with an editorial/spotlight block
}
export type ThemeProductCardData = StorefrontProductCard & {
  installmentSummary?: InstallmentSummary | null; // only populated for presets that show a price note (see §4.3)
};
export interface ThemeProductCardProps {
  product: ThemeProductCardData;
  priority?: boolean;
}
export interface ThemeProductGridProps {
  products: ThemeProductCardData[];
}
export interface ThemeFilterPanelProps {
  categories: { id: string; name: string; slug: string; parentId: string | null; productCount?: number }[];
  sizes: string[];
}
export interface ThemeHomeSectionsProps {
  sections: HomeSectionData[];
}
export interface ThemePdpLayoutProps {
  product: StorefrontProductDetail;
  relatedProducts: StorefrontProductCard[];
}
export interface ThemeCartDrawerProps {
  freeShippingThresholdCents: number | null;
}
export interface ThemeCartPageBodyProps {
  freeShippingThresholdCents: number | null;
}
export type ThemeFooterProps = Record<string, never>;

export interface ThemeComponentSet {
  key: import("@/lib/theme-preset").ThemePreset;
  AnnouncementStrip: ComponentType<ThemeAnnouncementStripProps>;
  Header: ComponentType<ThemeHeaderProps>;
  Footer: ComponentType<ThemeFooterProps>;
  HomeHero: ComponentType<ThemeHomeHeroProps>;
  ProductCard: ComponentType<ThemeProductCardProps>;
  ProductGrid: ComponentType<ThemeProductGridProps>;
  FilterPanel: ComponentType<ThemeFilterPanelProps>;
  HomeSections: ComponentType<ThemeHomeSectionsProps>;
  PdpLayout: ComponentType<ThemePdpLayoutProps>;
  CartDrawer: ComponentType<ThemeCartDrawerProps>;
  CartPageBody: ComponentType<ThemeCartPageBodyProps>;
}
