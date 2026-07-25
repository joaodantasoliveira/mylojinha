---
phase: 03-storefront
plan: 01
subsystem: ui
tags: [nextjs, zustand, nuqs, next-image, prisma, tailwind, storefront]

requires:
  - phase: 02-admin-panel
    provides: "getThemeSettings()/updateTheme() Server Actions reading/writing theme.* store_settings keys (plan 02-09)"
  - phase: 01-schema-foundation
    provides: "Prisma schema (Product/ProductVariant/ProductImage/Category), getStoreSettings()/revalidateTag cache mechanism"
provides:
  - "(storefront) route-group shell: Header/Footer wrapping all future public pages, runtime --color-primary/--color-secondary/--color-cta + --font-sans CSS var injection scoped to the storefront only"
  - "useCartStore (Zustand + localStorage persist): items, addItem/removeItem/updateQuantity/clear, drawer open state, cartSubtotalCents/cartItemCount helpers"
  - "src/server/storefront/products.ts: listStorefrontProducts/getProductBySlug/getRelatedProducts read-query layer, active-status-only, stock-badge fields derived via isLowStock"
  - "ProductCard server component, shared by future Home grid + PDP related products"
  - "next.config.ts images.remotePatterns derived safely from R2_PUBLIC_URL"
affects: [03-storefront]

tech-stack:
  added: [zustand, nuqs]
  patterns:
    - "Storefront theme CSS vars are injected as an inline style on a wrapper <div> inside (storefront)/layout.tsx, never touching :root/globals.css, keeping the admin's own --primary/--ring tokens completely isolated (same isolation boundary established by the admin's theme-preview.tsx in plan 02-09)"
    - "Root layout.tsx keeps Geist registered as --font-sans (admin's existing default, unchanged) and additively registers Inter/Roboto as their own vars; the storefront's FONT_VAR_MAP maps its 'geist' option back to var(--font-sans) instead of introducing a duplicate --font-geist var"
    - "Cart state lives entirely in a single Zustand store with zustand/middleware persist (localStorage key 'minha-loja-cart'), the only global client store per STACK.md's CRO/perf discipline"

key-files:
  created:
    - src/server/storefront/products.ts
    - src/store/cart-store.ts
    - src/store/cart-store.test.ts
    - "src/app/(storefront)/layout.tsx"
    - src/components/storefront/header.tsx
    - src/components/storefront/footer.tsx
    - src/components/storefront/product-card.tsx
  modified:
    - next.config.ts
    - src/app/layout.tsx

key-decisions:
  - "Kept Geist's next/font variable name as --font-sans (not renamed to --font-geist) so the admin panel's existing font-sans usage keeps resolving unmodified; storefront's FONT_VAR_MAP 'geist' entry points at var(--font-sans) instead of a new duplicate variable — literal plan pseudocode would have silently broken admin's default font"
  - "Acceptance-criteria grep counts for NuqsAdapter (plan expected 2, actual 3) and getThemeSettings (plan expected 1, actual 2) undercount because they didn't account for the import line matching in addition to the usage line(s) — functional property (single import + correct usage) is satisfied; not a code defect"

requirements-completed: [CRO-02]

duration: 35min
completed: 2026-07-25
---

# Phase 03 Plan 01: Storefront Foundation Summary

**Storefront route-group shell (Header/Footer + admin-theme-driven CSS var injection scoped to a wrapper div), a tested/persisted Zustand cart store, an active-only Prisma read-query layer for products, and a reusable server-rendered ProductCard — the foundation Home/PDP/Cart (plans 03-02/03/04) build on.**

## Performance

- **Duration:** ~35 min
- **Started:** 2026-07-25T04:XX:XXZ
- **Completed:** 2026-07-25T05:02:47Z
- **Tasks:** 3/3 completed
- **Files modified:** 9 (7 created, 2 modified)

## Accomplishments

- `next.config.ts` safely derives `images.remotePatterns` from `R2_PUBLIC_URL`, falling back to `[]` on missing/malformed env instead of crashing the build (T-03-01 mitigation)
- `src/server/storefront/products.ts` exports `listStorefrontProducts`/`getProductBySlug`/`getRelatedProducts`, all filtering `status: "active"` only, deriving `isOutOfStock`/`isLowStock`/`lowestAvailableStock` via the shared `isLowStock()` helper from `src/lib/stock.ts`
- `src/store/cart-store.ts` — Zustand + `persist` cart store (localStorage key `minha-loja-cart`), built TDD (RED test commit → GREEN implementation commit), 5/5 tests passing: add/increment-clamped/remove-at-zero/subtotal/itemCount
- `src/app/(storefront)/layout.tsx` — Server Component fetching `getThemeSettings()` and injecting `--color-primary`/`--color-secondary`/`--color-cta`/`--font-sans` as an inline style scoped to a wrapper `<div>`, wrapped in `NuqsAdapter` for future filter/sort URL state, rendering `Header`/`Footer` around `{children}`
- `Header` (client) — sticky, `h-16`, cart badge sourced from `useCartStore`/`cartItemCount`, icon-only trigger `aria-label="Abrir carrinho"`, opens the drawer via `openDrawer()` (drawer itself deferred to Phase 03-04)
- `Footer` (server, static) — store name + "Pagamento via Pix e cartão" trust line, no fabricated social proof
- `ProductCard` (server) — whole-card `<Link>` to `/produto/{slug}` with `sr-only` "Ver produto" text, `next/image` with responsive `sizes`, compare-at/current price via `formatMoneyBRL`, conditional "Últimas N unidades" badge
- Root `src/app/layout.tsx` additively registers Inter/Roboto `next/font` variables alongside the existing Geist registration, kept as `--font-sans` for admin backward compatibility
- `npx tsc --noEmit` and `npx next build` both exit 0 across all new/modified files

## Task Commits

Each task was committed atomically:

1. **Task 1: R2 image domain whitelist + storefront product read-query layer** - `81ab469` (feat)
2. **Task 2: Cart Zustand store** - `f693317` (test, RED) → `4e14bb3` (feat, GREEN)
3. **Task 3: Storefront layout shell (header/footer, theme injection, ProductCard)** - `81084d8` (feat)

## Files Created/Modified

- `next.config.ts` - `r2RemotePatterns()` derives `images.remotePatterns` from `R2_PUBLIC_URL` defensively
- `src/server/storefront/products.ts` - active-only product read-query layer (list/get-by-slug/related), stock-derived card fields
- `src/store/cart-store.ts` - `useCartStore`, `cartSubtotalCents`, `cartItemCount`
- `src/store/cart-store.test.ts` - 5 vitest cases covering add/increment-clamp/remove-at-zero/subtotal/itemCount
- `src/app/(storefront)/layout.tsx` - storefront route-group shell, theme CSS var injection, NuqsAdapter
- `src/components/storefront/header.tsx` - sticky header, logo/text, cart badge trigger
- `src/components/storefront/footer.tsx` - static footer with trust line
- `src/components/storefront/product-card.tsx` - shared grid/related-products card
- `src/app/layout.tsx` - additive Inter/Roboto font registration alongside existing Geist

## Decisions Made

- Kept Geist's `next/font` variable as `--font-sans` (unchanged) rather than renaming it to `--font-geist` as the plan's literal pseudocode suggested — the rename would have left nothing setting `--font-sans` at the root level, breaking the admin panel's existing font rendering (Rule 1 bug fix). The storefront's `FONT_VAR_MAP.geist` now points at `var(--font-sans)` instead of a duplicate var.
- Installed `zustand` and `nuqs` (both listed in STACK.md but not yet present in `package.json` before this plan)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Preserved `--font-sans` as Geist's variable name instead of renaming to `--font-geist`**
- **Found during:** Task 3, root `layout.tsx` edit
- **Issue:** The plan's literal code sample renames Geist's `next/font` variable from `--font-sans` to `--font-geist`. Since nothing else in the codebase sets `--font-sans` at the root/`:root` level (it was only ever set via Geist's `className` injection on `<html>`), this rename would silently break the admin panel's existing `font-sans` Tailwind utility usage across every admin page — a regression not caused by this plan's scope but directly introduced by following the plan verbatim.
- **Fix:** Kept `Geist({ variable: "--font-sans" })` unchanged; added Inter/Roboto with their own new variable names (`--font-inter`, `--font-roboto`). The storefront's `FONT_VAR_MAP` maps the `"geist"` theme option to `var(--font-sans)` (the pre-existing default) instead of a new `--font-geist` variable.
- **Files modified:** `src/app/layout.tsx`, `src/app/(storefront)/layout.tsx`
- **Verification:** `npx next build` succeeds; admin routes' font rendering is unaffected (no admin file touched beyond the shared root layout, and the shared variable name is preserved)
- **Committed in:** `81084d8` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - bug prevention in a shared/admin-affecting file). No architectural changes, no scope creep. Two of the plan's acceptance-criteria grep counts (`NuqsAdapter` expected 2 vs actual 3; `getThemeSettings` expected 1 vs actual 2) are off due to the plan's estimate not accounting for import-line matches in addition to usage-line matches — the underlying properties (correct single import + correct usage) are both satisfied; not treated as a deviation requiring a fix.

## Issues Encountered

None beyond the deviation above.

## User Setup Required

None — reuses already-configured R2 (`R2_PUBLIC_URL`) and `store_settings`/theme mechanisms; no new environment variables introduced.

## Next Phase Readiness

- `(storefront)/layout.tsx`, `Header`, `Footer`, `ProductCard`, `useCartStore`, and `src/server/storefront/products.ts` are all ready for Home (03-02), PDP (03-03), and Cart (03-04) to import directly, per this plan's `must_haves.artifacts` contract
- No page currently renders under `(storefront)` yet — that's explicitly out of scope for this plan (Home lands in 03-02); the route group and its layout compile cleanly via `next build`
- No blockers for 03-02 onward

---
*Phase: 03-storefront*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 9 key files verified present on disk; all 4 task commits (81ab469, f693317, 4e14bb3, 81084d8) verified in git log.
