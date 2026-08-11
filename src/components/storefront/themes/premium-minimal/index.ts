import type { ThemeComponentSet } from "../types";
import { AnnouncementStrip } from "./announcement-strip";
import { Header } from "./header";
import { Footer } from "./footer";
import { HomeHero } from "./home-hero";
import { ProductCard } from "./product-card";
import { ProductGrid } from "./product-grid";
import { FilterPanel } from "./filter-panel";
import { HomeSections } from "./home-sections";
import { PdpLayout } from "./pdp-layout";
import { CartDrawer } from "./cart-drawer";
import { CartPageBody } from "./cart-page-body";

export const premiumMinimalTheme: ThemeComponentSet = {
  key: "premium-minimal",
  AnnouncementStrip,
  Header,
  Footer,
  HomeHero,
  ProductCard,
  ProductGrid,
  FilterPanel,
  HomeSections,
  PdpLayout,
  CartDrawer,
  CartPageBody,
};
