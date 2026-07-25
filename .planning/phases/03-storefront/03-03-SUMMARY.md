---
phase: 03-storefront
plan: 03
subsystem: ui
tags: [nextjs, prisma, tailwind, vitest, storefront, pdp]

requires:
  - phase: 03-storefront
    provides: "getProductBySlug/getRelatedProducts (products.ts), useCartStore, ProductCard, isLowStock, formatMoneyBRL (plan 03-01)"
provides:
  - "src/server/storefront/product-detail.ts: getPdpData(slug) orchestration (product + related products, null on missing/inactive)"
  - "/produto/[slug] PDP route: gallery, discount-aware price block, chip-based variant selector with real stock, add-to-cart/buy-now CTAs, IntersectionObserver-driven mobile sticky bar, related products"
  - "resolveVariant<V>() pure size+color -> variant resolution function, reused by VariantSelector and testable independent of rendering"
affects: [03-storefront]

tech-stack:
  added: []
  patterns:
    - "PDP's variant selection + CTA logic lives in one client island (PdpInteractive, exported from pdp-cta.tsx) that renders both the in-content CTA block and the mobile sticky bar, sharing one handleAdd/selectedVariant state instead of wiring a ref manually across two separate client components"
    - "VariantSelector/resolveVariant are generic over the variant shape (<V extends SelectableVariant>) so the PDP can pass full StorefrontProductDetail variants (with priceCents/sku) through onVariantChange while the pure resolution logic stays testable against a minimal shape"
    - "Sticky mobile CTA bar visibility is IntersectionObserver-driven (watching the in-content CTA block), never scroll-position math, per UI-SPEC"

key-files:
  created:
    - src/server/storefront/product-detail.ts
    - src/components/storefront/gallery.tsx
    - src/components/storefront/variant-selector.tsx
    - src/components/storefront/variant-selector.test.ts
    - src/components/storefront/pdp-cta.tsx
    - src/components/storefront/sticky-cta-bar.tsx
    - src/components/storefront/related-products.tsx
    - "src/app/(storefront)/produto/[slug]/page.tsx"
  modified: []

key-decisions:
  - "VariantSelector and resolveVariant made generic (<V extends SelectableVariant>) rather than fixed to the minimal test-shape interface, so the PDP's full StorefrontProductDetail variant objects (carrying priceCents/sku) flow back through onVariantChange without a cast, while the RED/GREEN test suite still exercises the pure logic against the minimal SelectableVariant shape"
  - "'Comprar agora' routes to /checkout (a route that does not exist yet) per the plan's explicit instruction — Phase 4 owns building that route; no checkout logic implemented here"

requirements-completed: [PDP-01, PDP-02, PDP-03, CRO-02, CRO-03]

duration: ~30min
completed: 2026-07-25
---

# Phase 03 Plan 03: Product Detail Page Summary

**Product detail page (`/produto/[slug]`) with a mobile-swipe/desktop-thumbnail image gallery, discount-aware price block, chip-based variant selector resolving real per-variant stock (never a dropdown), add-to-cart/buy-now CTAs feeding a shared cart-store handler, an IntersectionObserver-driven mobile sticky CTA bar, and a related-products carousel — all server-rendered except the three client islands (gallery, variant selector, PDP interactive/CTA).**

## Performance

- **Duration:** ~30 min
- **Completed:** 2026-07-25
- **Tasks:** 3/3 completed
- **Files modified:** 8 (all created)

## Accomplishments

- `src/server/storefront/product-detail.ts` — `getPdpData(slug)` composes `getProductBySlug` + `getRelatedProducts(limit: 8)`, returns `null` on missing/inactive product for the page to call `notFound()` (T-03-07/T-03-09 mitigations inherited)
- `src/components/storefront/gallery.tsx` — mobile horizontal snap-scroll carousel with a dot-indicator row tracking scroll position, desktop vertical thumbnail strip that swaps the main image on click/hover, first image `priority`-loaded (LCP), neutral `bg-muted` placeholder when a product has zero images (never a broken-image icon)
- `src/components/storefront/variant-selector.tsx` — chip/swatch-based selector (never a `<select>`), `resolveVariant<V>()` extracted as a generic pure function so size+color resolution is unit-testable without rendering; per-combination disabled/"Esgotado" state, "Últimas N unidades" low-stock badge via `isLowStock()`, reactive "Selecione um tamanho"/"Selecione uma cor" validation text gated by a parent-controlled `showValidation` prop
- `src/components/storefront/variant-selector.test.ts` — 3/3 vitest cases: exact-match available variant, exact-match out-of-stock (Esgotado) variant, and unresolved (null) combination — built TDD (RED commit `25b19af` confirmed failing on missing module, then GREEN commit `e5f1cef`)
- `src/components/storefront/pdp-cta.tsx` — exports `PdpInteractive`, the single client island composing the price block, variant selector, in-content CTA pair, and the sticky bar's shared `handleAdd`/`selectedVariant` state; "Adicionar ao carrinho" adds to cart and opens the drawer on desktop only (`window.innerWidth >= 1024`), never auto-opens on mobile; "Comprar agora" adds to cart then `router.push("/checkout")`; out-of-stock products render a single disabled "Produto esgotado" button instead of the CTA pair
- `src/components/storefront/sticky-cta-bar.tsx` — `IntersectionObserver` watches the in-content CTA block via a shared ref, shows the fixed bottom bar (thumbnail + price + compact CTA pair, `pb-[env(safe-area-inset-bottom)]`) only once that block scrolls out of view, `lg:hidden`
- `src/components/storefront/related-products.tsx` — renders `null` when there are no related products (never an empty-state message, per UI-SPEC), reuses `ProductCard` in the same peek-next-card horizontal-scroll pattern as home's carousel sections
- `src/app/(storefront)/produto/[slug]/page.tsx` — Next.js 16 async `params` (Promise, awaited) convention, `notFound()` on missing/inactive slug, two-column `lg:grid` layout with the info column `lg:sticky lg:top-20`, product description rendered via `dangerouslySetInnerHTML` (same accepted trust boundary as the admin's own Tiptap-authored content)
- `npx tsc --noEmit` and `npx next build` both exit 0; `/produto/[slug]` compiles as a dynamic (`ƒ`) route

## Task Commits

1. **Task 1: PDP data layer** — `9dad265` (feat)
2. **Task 2: Gallery + variant selector** — `25b19af` (test, RED) → `e5f1cef` (feat, GREEN)
3. **Task 3: PDP page composition** — `01361db` (feat)

## TDD Gate Compliance

RED gate (`25b19af test(03-03): add failing test for variant resolution logic`) confirmed failing (module not found) before any implementation existed. GREEN gate (`e5f1cef feat(03-03): gallery + variant selector client islands`) confirmed passing (3/3). No separate REFACTOR commit was needed — the implementation as written in the GREEN commit required no further cleanup.

## Files Created/Modified

- `src/server/storefront/product-detail.ts` — `getPdpData` orchestration
- `src/components/storefront/gallery.tsx` — mobile swipe / desktop thumbnail image viewer
- `src/components/storefront/variant-selector.tsx` — chip-based selector + `resolveVariant<V>()`
- `src/components/storefront/variant-selector.test.ts` — 3 vitest cases
- `src/components/storefront/pdp-cta.tsx` — `PdpInteractive` client island (price, selector, CTAs, sticky bar composition)
- `src/components/storefront/sticky-cta-bar.tsx` — mobile sticky CTA bar
- `src/components/storefront/related-products.tsx` — related products carousel
- `src/app/(storefront)/produto/[slug]/page.tsx` — PDP route

## Decisions Made

- Widened `VariantSelector`/`resolveVariant` to be generic over the variant shape (`<V extends SelectableVariant>`) instead of the plan's literal fixed-interface pseudocode, so the PDP could pass full `StorefrontProductDetail["variants"][number]` objects (carrying `priceCents`/`sku`, needed for the price-override and cart-item logic) through `onVariantChange` without an unsafe cast, while keeping the RED/GREEN test suite scoped to the minimal `SelectableVariant` shape the plan's `<behavior>` section specified.
- "Comprar agora" routes to `/checkout`, a route that does not exist yet in this codebase — per this plan's explicit instruction, Phase 4 owns building that route; no checkout logic was implemented or stubbed here. (The task context note about routing to `/carrinho` instead was superseded by the plan file itself, which explicitly specifies `/checkout` as the buy-now target — followed the plan's own specification per the task instructions.)

## Deviations from Plan

### Auto-fixed Issues

None — no bugs, missing critical functionality, or blockers were encountered requiring Rule 1-3 fixes. The generic-type widening above is a mechanical type-safety improvement over the plan's literal pseudocode, not a behavioral deviation.

### Acceptance-criteria grep count notes (non-issues)

Several acceptance-criteria greps in the plan expected exact counts of 1 but the actual implementation returns 2, consistent with the same estimate-undercount pattern documented in plans 03-01/03-02 (the plan's grep count didn't account for both a usage occurrence and a second legitimate occurrence, e.g. an import/type-annotation line or a second correct usage site):
- `grep -c "priority" gallery.tsx` → 2 (mobile first-slide `priority` + desktop main-image `priority={activeIndex === 0}` — both are the same "first image eager-loads" property, just applied to both responsive layouts)
- `grep -c "IntersectionObserver" sticky-cta-bar.tsx` → 2 (the `new IntersectionObserver(...)` call + the `useRef<IntersectionObserver | null>` type annotation)
- `grep -c "notFound" page.tsx` → 2 (the import statement + the `notFound()` call)

All underlying functional properties (first image eager-loaded, IntersectionObserver-driven visibility, notFound() called on missing product) are satisfied; not treated as defects.

## Issues Encountered

None.

## User Setup Required

None — reuses already-configured Prisma/cart-store/theme mechanisms from plan 03-01; no new environment variables or dependencies introduced.

## Next Phase Readiness

- PDP is fully live at `/produto/[slug]`: gallery, discount-aware pricing, real-stock variant selection, add-to-cart/buy-now (buy-now routes toward `/checkout`, a Phase 4 target), mobile sticky CTA bar, and related products all render from live admin/seed data
- Plan 03-04 (Cart) can proceed independently — `useCartStore` is already wired end-to-end from the PDP's "Adicionar ao carrinho"/"Comprar agora" actions
- Phase 4 (Checkout) will need to create the `/checkout` route this plan's "Comprar agora" button already routes toward; until then, that button adds to cart and navigates to a route that will 404 — acceptable per this plan's explicit scope (routing toward the future checkout stub, not implementing it)

---
*Phase: 03-storefront*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 8 key files verified present on disk; all 4 task commits (9dad265, 25b19af, e5f1cef, 01361db) verified in git log.
