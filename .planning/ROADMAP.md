# Roadmap: Minha Loja

## Overview

Minha Loja is built in the exact order requested by the user — schema, then admin, then storefront, then checkout — with two cross-cutting mechanisms pulled earlier than their "obvious" home based on architecture research: the `store_settings` cached-read path is a Phase 1 (schema) deliverable so no-deploy theming works from day one, and the `PaymentProvider` interface + mock adapter is built as the first plan of Phase 4 (checkout), before any checkout UI, so the riskiest integration point has a stable, realistic contract to build against. The journey runs from an empty repo with a correctly-modeled database, through a fully data-driven admin back-office, to a fast mobile-first storefront, and finally to an own-checkout flow (Pix/card via a swappable payment abstraction) that closes the loop back into order management.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Schema & Foundation** - Data model, migrations, seed data, and the store-settings cache mechanism that everything else builds on. (completed 2026-07-24)
- [x] **Phase 2: Admin Panel** - Dono da loja manages products, catalog, theme/appearance, orders, customers, coupons, shipping, pixels, and dashboard metrics — all without touching code. (completed 2026-07-25)
- [x] **Phase 3: Storefront** - Customer browses a fast, mobile-first store (home, PDP, cart) fully driven by admin-configured data. (completed 2026-07-25)
- [x] **Phase 3.1: Storefront Visual Redesign** (INSERTED) - Restyle the storefront (built with a generic placeholder look before the niche was defined) into a distinctive, credible, high-converting fashion/apparel visual identity, without touching data-fetching/business logic that already works. (completed 2026-07-27)
- [x] **Phase 3.2: Multi-Theme Foundation** (INSERTED) - theme.preset setting, component-resolution registry/contract, admin picker, current storefront relocated into the `premium-minimal` preset with zero behavior change (other 4 preset keys placeholder to premium-minimal until 3.3/3.4). (completed 2026-08-11)
- [ ] **Phase 3.3: Preset Themes — Boutique Confiança + Editorial de Luxo** (INSERTED) - Two of the four net-new presets fully designed and wired (home/PDP/cart).
- [ ] **Phase 3.4: Preset Themes — Loja Completa + Streetwear Bold + Final Verification** (INSERTED) - Remaining two presets fully designed and wired, plus end-to-end verification that all 5 presets work and switch correctly.
- [x] **Phase 4: Checkout** - Customer completes a purchase end-to-end (Pix/card) through an own, gateway-agnostic checkout with correct order/payment state. (completed 2026-07-25)

## Phase Details

### Phase 1: Schema & Foundation
**Goal**: The complete, correctly-modeled data foundation exists so admin, storefront, and checkout can all be built against real data without future schema rework.
**Depends on**: Nothing (first phase)
**Requirements**: None owned directly — this phase is foundational infrastructure that every other phase's requirements depend on (variant-level stock, order/payment modeling, and the `store_settings` mechanism underlie PROD-*, THEME-*, ORDER-*, CHK-* delivered in later phases).
**Success Criteria** (what must be TRUE):
  1. Prisma schema models Product → ProductVariant (stock) → ProductImage, Category/Collection (many-to-many), Order/OrderItem/Payment (price/name snapshotted), Coupon, ShippingConfig, and StoreSetting (key-value rows), and migrations apply cleanly against Supabase Postgres.
  2. A seed script populates realistic sample data (products with variants/images, categories, store settings) so Phase 2/3 have real data to build against.
  3. A `getStoreSettings()` cached-read accessor returns settings and reflects an update immediately after `revalidateTag` is called, verified directly (script/test) before any admin UI exists.
  4. The app uses Supabase's pooled connection string (Supavisor/PgBouncer) at runtime and the direct URL only for migrations, via a Prisma client singleton, verified not to exhaust connections under concurrent test queries.
**Plans**: 3 plans

Plans:
- [x] 01-01-PLAN.md — Scaffold Next.js 16 app + author full 13-model Prisma schema + Prisma client singleton
- [x] 01-02-PLAN.md — [BLOCKING] Push schema to Supabase Postgres + seed realistic sample data
- [x] 01-03-PLAN.md — getStoreSettings() cached-read mechanism + revalidateTag + connection-pool concurrency verification

### Phase 2: Admin Panel
**Goal**: Dono da loja can log in and fully manage the store — products, catalog, appearance, orders, customers, coupons, shipping, pixels, and metrics — with every change reflected without a deploy.
**Depends on**: Phase 1
**Requirements**: AUTH-01, AUTH-02, AUTH-03, PROD-01, PROD-02, PROD-03, PROD-04, CAT-01, CAT-02, THEME-01, THEME-02, THEME-03, ORDER-01, ORDER-02, ORDER-03, CUST-01, COUP-01, SHIP-01, PIXEL-01, DASH-01
**Success Criteria** (what must be TRUE):
  1. Admin logs in at `/admin` with Better Auth, stays logged in across navigation/refresh, and is redirected to login when unauthenticated.
  2. Admin creates/edits/deletes a product with variants (size/color, independent stock per variation), uploads and reorders multiple images with a chosen cover photo, and sees a visual low-stock alert per variant.
  3. Admin creates categories/subcategories and thematic collections, and edits theme (colors, font, logo, favicon), banners (with scheduling), and home layout sections — with changes visible on the storefront without a deploy.
  4. Admin views the order list and detail (items, customer, address, payment method), updates order status and adds a tracking code, views a customer list with order history, creates coupons (%, fixed, free shipping) with validity/minimum rules, configures fixed shipping rates by region/CEP range, sets pixel IDs (Meta/GA4/TikTok), and views dashboard metrics (sales day/month, AOV, top products, pending orders).
**Plans**: 10 plans
**UI hint**: yes

Plans:
- [x] 02-01-PLAN.md — Better Auth setup + middleware + admin shell (sidebar/topbar, blue-600 accent)
- [x] 02-02-PLAN.md — Cloudflare R2 presigned-upload infrastructure (shared by products/theme/banners)
- [x] 02-03-PLAN.md — Product CRUD + variants (independent stock, low-stock alert)
- [x] 02-04-PLAN.md — Product image upload, drag-reorder, cover photo
- [x] 02-05-PLAN.md — Categories/subcategories + thematic collections
- [x] 02-06-PLAN.md — Coupons (%/fixed/free-shipping) + fixed shipping rules by CEP range
- [x] 02-07-PLAN.md — Order list/detail/status+tracking + customer list
- [x] 02-08-PLAN.md — Pixel IDs (Meta/GA4/TikTok) + dashboard metrics
- [x] 02-09-PLAN.md — Theme editor (colors/font/logo/favicon) with live preview
- [x] 02-10-PLAN.md — Banner editor (scheduling) + home layout section composer

### Phase 3: Storefront
**Goal**: A customer can browse the store, discover products, and build a cart on a fast, mobile-first experience, fully driven by admin-configured data and appearance.
**Depends on**: Phase 2 (needs real admin-managed catalog, theme, and settings to render against)
**Requirements**: HOME-01, HOME-02, PDP-01, PDP-02, PDP-03, CART-01, CART-02, CRO-01, CRO-02, CRO-03
**Success Criteria** (what must be TRUE):
  1. Customer sees the home page with the admin-configured main banner, a product grid with filters (category, price, size) and sorting, and configurable sections (best-sellers, new arrivals, deals).
  2. Customer opens a product page with a zoomable image gallery, strikethrough discounted price when applicable, variant selection showing available stock, related products, and can click "Buy Now" (goes straight to checkout) or "Add to Cart".
  3. Customer adds/removes items and updates quantity in the cart (drawer and full page) without leaving the page, seeing subtotal and a free-shipping progress bar.
  4. Every page in the shopping flow is mobile-first and responsive, images are optimized (WebP/AVIF, lazy-loaded), and a sticky mobile add-to-cart/buy-now bar stays visible while scrolling the PDP.
**Plans**: 4 plans
**UI hint**: yes

Plans:
- [x] 03-01-PLAN.md — Storefront foundation: layout/header/footer, runtime theme CSS-var injection, R2 image domain whitelist, ProductCard, cart Zustand store, product read-query layer
- [x] 03-02-PLAN.md — Home page: admin banner, filterable/sortable product grid, admin-composed home sections
- [x] 03-03-PLAN.md — PDP: gallery, variant selector, price, add-to-cart/buy-now CTAs, sticky mobile bar, related products
- [x] 03-04-PLAN.md — Cart drawer + full page + free-shipping bar + /checkout stub handoff

### Phase 3.1: Storefront Visual Redesign (INSERTED)
**Goal**: The storefront looks and feels like a distinctive, credible, high-converting fashion/apparel brand — not a generic template — without regressing any working data-fetching, cart, or checkout-handoff logic from Phase 3.
**Depends on**: Phase 3 (restyles existing components/pages, doesn't rebuild data layer)
**Requirements**: None new — this is a visual-quality upgrade of HOME-01, HOME-02, PDP-01, PDP-02, PDP-03, CART-01, CART-02, CRO-01 (requirement IDs already satisfied functionally; this phase raises visual/credibility bar, not functional scope)
**Trigger**: User decision (2026-07-27) — niche defined as moda/vestuário after Phase 3 shipped with a deliberately generic placeholder look; user wants the storefront to look "diferente de tudo" and convert/build credibility.
**Success Criteria** (what must be TRUE):
  1. A distinctive fashion-appropriate visual direction (typography, color usage, imagery treatment, layout rhythm) is defined and documented, backed by research on high-converting fashion e-commerce design — not a generic neutral template.
  2. Home page, PDP, and cart are restyled to this new direction while every existing functional behavior (filters, variant selection, add-to-cart, checkout handoff, admin-driven theme colors) keeps working exactly as before.
  3. Trust/credibility elements appropriate to fashion e-commerce are visually reinforced (payment icons, real stock/social-proof signals, professional photography treatment, polished empty/loading states) without fabricating fake signals.
  4. `npx tsc --noEmit` and `npx next build` pass cleanly; no regression in Phase 3/4 tests.
**Plans**: 4 plans
**UI hint**: yes

Plans:
- [x] 03.1-01-PLAN.md — Foundation: Fraunces --font-serif token, computed-contrast Announcement Strip, shared PaymentTrustLine
- [x] 03.1-02-PLAN.md — Home page restyle: portrait product cards + hover-swap, editorial spotlight section, Display serif typography
- [x] 03.1-03-PLAN.md — PDP restyle: portrait gallery, Display serif title/price, size-guide modal, trust line
- [x] 03.1-04-PLAN.md — Cart restyle: serif typography, reinforced free-shipping bar, trust line

### Phase 3.2: Multi-Theme Foundation (INSERTED)
**Goal**: The technical foundation for selectable storefront themes exists and is production-safe: a `theme.preset` setting, a component-resolution registry covering all 5 preset keys, the current (Phase 3.1) storefront relocated into the `premium-minimal` preset with zero behavior change, and an admin picker — even though only `premium-minimal` is a real, fully-designed preset yet (the other 4 keys resolve to `premium-minimal` as a safe placeholder until Phases 3.3/3.4 replace them).
**Depends on**: Phase 3.1 (relocates its output into the new preset structure), Phase 2 (Theme Editor gets the new preset picker control)
**Requirements**: None new — presentation-layer capability upgrade of HOME-01, HOME-02, PDP-01, PDP-02, PDP-03, CART-01, CART-02, CRO-01, THEME-01 (adds a `theme.preset` store_settings key; no new Prisma schema needed since StoreSetting is already a flexible key-value table)
**Trigger**: User decision (2026-07-27) — after seeing 5 sketch-mode theme mockups (`.planning/sketches/001-storefront-theme-directions/`), user wants all 5 to be real, selectable, production themes. Split from a single oversized "Phase 3.2: Multi-Theme Storefront System" into 3.2 (foundation) / 3.3 (presets A+B) / 3.4 (presets C+D+verification) by the planner's own `## PHASE SPLIT RECOMMENDED` (approved 2026-08-10) — the original scope exceeded a single planning pass's full-fidelity budget (~17-19 plans estimated).
**Success Criteria** (what must be TRUE):
  1. A `theme.preset` value in `store_settings` selects among the 5 preset keys; the admin Theme Editor has a visual picker for it (radio-card grid), saved the same way other THEME-01 fields are (no redeploy) — even though 4 of the 5 keys currently render identically to `premium-minimal`.
  2. `src/components/storefront/themes/{preset}/` exists for all 5 keys with a shared `ThemeComponentSet` TypeScript contract; `premium-minimal/` contains the real, relocated Phase 3.1 components; the other 4 directories re-export `premium-minimal`'s set as a temporary, explicitly-marked placeholder.
  3. A server-side `getActiveThemeComponents()` resolver (not a giant if/else scattered across pages) maps the active preset to its component set for home, PDP, and cart; switching the (currently cosmetic) preset value never touches `listStorefrontProducts`, `getProductBySlug`, the Zustand cart store, checkout handoff, or any Server Action.
  4. `npx tsc --noEmit`, `npx next build`, and the full existing test suite pass cleanly; the default `premium-minimal` preset is verified pixel/behavior-identical to pre-refactor Phase 3.1 (production safety net, since this app is live).
**Plans**: 9 plans
**UI hint**: yes

Plans:
- [x] 03.2-01-PLAN.md — Foundation: theme.preset setting + ThemeComponentSet contract + additive data helpers (getActiveBanners, productCount, installment summary, announcement slots)
- [x] 03.2-02-PLAN.md — Relocate chrome: Header, Footer, AnnouncementStrip(+client) into themes/premium-minimal/
- [x] 03.2-03-PLAN.md — Relocate HomeHero (merges Banner + EditorialSpotlight) into themes/premium-minimal/
- [x] 03.2-04-PLAN.md — Relocate ProductCard, ProductGrid, FilterPanel, HomeSections into themes/premium-minimal/
- [x] 03.2-05-PLAN.md — Relocate CartDrawer, CartPageBody into themes/premium-minimal/
- [x] 03.2-06-PLAN.md — Admin Theme Editor preset picker (5-item radio-card grid)
- [x] 03.2-07-PLAN.md — Extract usePdpAddToCart hook + relocate PdpLayout (folds in RelatedProducts) into themes/premium-minimal/
- [x] 03.2-08-PLAN.md — Assemble premiumMinimalTheme + 4 placeholder presets + registry + getActiveThemeComponents resolver
- [x] 03.2-09-PLAN.md — Page-level cutover (layout/page/produto/carrinho) + delete old files + full verification + human sign-off

### Phase 3.3: Preset Themes — Boutique Confiança + Editorial de Luxo (INSERTED)
**Goal**: Two of the four net-new presets (A "Boutique Confiança", B "Editorial de Luxo") are fully designed and wired — the admin can select either one and see a genuinely distinct, fully-functional storefront (home, PDP, cart), not the `premium-minimal` placeholder.
**Depends on**: Phase 3.2 (component contract, registry, resolver must exist and be verified first)
**Requirements**: None new — see Phase 3.2 requirements note (same requirement IDs, presentation-layer only)
**Trigger**: Continuation of the Phase 3.2 split (see Phase 3.2's Trigger note).
**Success Criteria** (what must be TRUE):
  1. Preset A (Boutique Confiança — Manrope, mega-menu/trust-row/promo-bar chrome, ~10% accent usage per the sketch's structural reference) is fully implemented per `03.2-UI-SPEC.md` §Per-Preset A: Header, Footer, AnnouncementStrip, HomeHero, ProductCard, ProductGrid, FilterPanel, HomeSections, PdpLayout, CartDrawer, CartPageBody.
  2. Preset B (Editorial de Luxo — Cormorant Garamond, quiet-luxury single-hero/editorial-row, no ratings/badges) is fully implemented per `03.2-UI-SPEC.md` §Per-Preset B, same component list.
  3. Both presets read `--color-primary`/`--color-secondary`/`--color-cta` from the runtime mechanism (no hardcoded brand hex); both honor the Anti-Fabrication Adaptations table (no fake ratings/cashback/countdowns).
  4. `npx tsc --noEmit`, `npx next build`, and the full test suite pass with either preset A or B active; `premium-minimal` and the still-placeholder C/D presets remain unaffected.
**Plans**: TBD
**UI hint**: yes

Plans:
- [ ] 03.3-01: TBD

### Phase 3.4: Preset Themes — Loja Completa + Streetwear Bold + Final Verification (INSERTED)
**Goal**: The remaining two presets (C "Loja Completa", D "Streetwear Bold") are fully designed and wired, and the entire 5-preset multi-theme system is verified end-to-end — this phase closes out the full "Multi-Theme Storefront System" capability the user asked for.
**Depends on**: Phase 3.2 (foundation), Phase 3.3 (established pattern/precedent for building a net-new preset against the contract)
**Requirements**: None new — see Phase 3.2 requirements note
**Trigger**: Continuation of the Phase 3.2 split (see Phase 3.2's Trigger note).
**Success Criteria** (what must be TRUE):
  1. Preset C (Loja Completa — Roboto Condensed, always-visible sidebar + accordion category tree via the new shadcn `accordion` primitive, dense 5-column grid, deliberately higher ~40-50% accent usage) is fully implemented per `03.2-UI-SPEC.md` §Per-Preset C.
  2. Preset D (Streetwear Bold — Anton, dark theme, marquee ticker, uppercase chrome, ~15-20% accent usage) is fully implemented per `03.2-UI-SPEC.md` §Per-Preset D.
  3. All 5 presets (premium-minimal, boutique-confianca, editorial-luxo, loja-completa, streetwear-bold) are real (no placeholders remain in the registry) and pass `npx tsc --noEmit` + `npx next build` + the full test suite.
  4. A final cross-preset smoke verification confirms: switching `theme.preset` in the admin actually changes what the storefront renders for home/PDP/cart under each of the 5 values, brand color from THEME-01 is respected in every preset, and no preset regresses Phase 3/3.1/4 functional behavior (filters, variant selection, add-to-cart, checkout handoff).
**Plans**: TBD
**UI hint**: yes

Plans:
- [ ] 03.4-01: TBD

### Phase 4: Checkout
**Goal**: A customer can complete a purchase end-to-end (identification through payment confirmation) inside the site, with order and payment state always kept correct and automatically in sync — built on a payment abstraction that can accept a real gateway later without a rewrite.
**Depends on**: Phase 3 (cart and data contract), Phase 1 (schema), Phase 2 (order management screens, shipping/coupon config)
**Requirements**: COUP-02, SHIP-02, CHK-01, CHK-02, CHK-03, CHK-04, CHK-05, CHK-06, PIXEL-02
**Success Criteria** (what must be TRUE):
  1. A `PaymentProvider` interface (`createPixCharge`, `createCardCharge`, `getPaymentStatus`, `handleWebhook`) exists with a realistic mock adapter simulating pending/approved/declined/expired states, and all checkout code calls only the interface — never gateway-specific logic.
  2. Customer completes guest identification (name/email/phone), enters a CEP with ViaCEP-based address autofill and sees calculated shipping, applies a coupon with server-side validation and total recalculation, and reviews an order summary before confirming.
  3. Customer pays via Pix (QR code + copy-and-paste) or installment credit card through the `PaymentProvider` interface, then lands on a thank-you page whose payment status updates in real time (polling and/or webhook).
  4. The payment webhook updates order status automatically and idempotently — duplicate or out-of-order deliveries do not corrupt state — and stock is decremented atomically (no overselling) as part of order creation.
  5. Standard pixel events (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase) fire automatically across the storefront and checkout flow using the IDs configured in Phase 2.
**Plans**: 7 plans
**UI hint**: yes

Plans:
- [x] 04-01-PLAN.md — PaymentProvider interface + realistic MockAdapter (pending/approved/declined/expired) + provider factory
- [x] 04-02-PLAN.md — ViaCEP lookup + shipping cost calculation by CEP range + server-side coupon validation
- [x] 04-03-PLAN.md — Atomic order-creation transaction (stock decrement + Order/OrderItem/Payment + PaymentProvider charge)
- [x] 04-04-PLAN.md — Checkout shell/stepper + Step 1 Identificação + Step 2 Entrega (CEP autofill + shipping display)
- [x] 04-05-PLAN.md — Step 3 Pagamento (method/installments/coupon) + Step 4 Revisão (summary + submit)
- [x] 04-06-PLAN.md — Idempotent webhook handler + payment-status polling route + thank-you page (Pix panel, live status)
- [x] 04-07-PLAN.md — Pixel events (PageView/ViewContent/AddToCart/InitiateCheckout/Purchase) wired across storefront + checkout

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Schema & Foundation | 3/3 | Complete   | 2026-07-24 |
| 2. Admin Panel | 10/10 | Complete   | 2026-07-25 |
| 3. Storefront | 4/4 | Complete   | 2026-07-25 |
| 4. Checkout | 7/7 | Complete   | 2026-07-25 |
| 3.1 Storefront Visual Redesign | 4/4 | Complete   | 2026-07-27 |
