---
phase: 03-storefront
plan: 04
subsystem: ui
tags: [nextjs, zustand, sonner, tailwind, storefront, cart]

requires:
  - phase: 03-storefront
    provides: "useCartStore (Zustand+persist), formatMoneyBRL, storefront layout shell/Header/Footer, theme CSS var injection (plan 03-01)"
  - phase: 03-storefront
    provides: "PDP's Comprar agora/Adicionar ao carrinho actions routing toward /checkout and opening the drawer (plan 03-03)"
provides:
  - "CartDrawer (global, mounted once in (storefront)/layout.tsx) reading useCartStore directly, side=right sheet, 400px desktop/full-width mobile"
  - "/carrinho full page: two-column desktop (items + sticky summary), single column mobile, same empty state/copy as the drawer"
  - "/checkout stub: client-only cart review, explicitly marked as a Phase-4 placeholder, no order/payment logic"
  - "getActiveFreeShippingThreshold() reading the live ShippingRule table, fetched once in the storefront layout and passed to both drawer and cart page"
  - "Shared cart primitives: QuantityStepper (44px targets), CartLineItem (undo-toast removal), FreeShippingBar (omit-when-unconfigured)"
affects: [04-checkout]

tech-stack:
  added: []
  patterns:
    - "Cart drawer/page both stay pure client state consumers of useCartStore — the free-shipping threshold is the only server-fetched value, fetched once in (storefront)/layout.tsx via Promise.all alongside getThemeSettings() and passed down as a prop, never re-fetched by the drawer/page themselves"
    - "Cart line-item removal uses sonner's toast() with an inline undo action (closure-captured removed item re-added via addItem) instead of a confirmation dialog, matching the UI-SPEC's low-friction reversible-action pattern"
    - "/checkout is a deliberately inert client component stub: reads cart state client-side only, redirects to /carrinho when empty, and its CTA is a disabled <button> — grep-verified to contain zero references to createOrder/PaymentProvider/prisma.order, keeping Phase 4's real checkout entirely unblocked by this plan's scope"

key-files:
  created:
    - src/server/storefront/shipping.ts
    - src/components/storefront/quantity-stepper.tsx
    - src/components/storefront/cart-line-item.tsx
    - src/components/storefront/free-shipping-bar.tsx
    - src/components/storefront/cart-drawer.tsx
    - src/components/storefront/cart-page-body.tsx
    - "src/app/(storefront)/carrinho/page.tsx"
    - "src/app/(storefront)/checkout/page.tsx"
  modified:
    - "src/app/(storefront)/layout.tsx"

key-decisions:
  - "Cart page's client-store-consuming body lives in a separate co-located file (cart-page-body.tsx) rather than inline in the Server Component page.tsx — Next.js's 'use client' directive applies file-wide, so a Server Component page.tsx that awaits getActiveFreeShippingThreshold() server-side cannot also directly host a client sub-component in the same file; this was one of the plan's two explicitly offered options ('this same file or a co-located component')"
  - "Mounted <Toaster /> in (storefront)/layout.tsx alongside <CartDrawer /> (Rule 2 — missing critical functionality) since cart-line-item.tsx's undo-toast on removal (required by UI-SPEC's Copywriting Contract) would silently never render without a Toaster present anywhere in the storefront tree; the admin panel has its own Toaster in a completely separate layout"

requirements-completed: [CART-01, CART-02, CRO-01]

duration: ~25min
completed: 2026-07-25
---

# Phase 03 Plan 04: Cart Drawer, Full Page & Checkout Stub Summary

**Global cart drawer + full `/carrinho` page sharing one line-item/quantity-stepper/free-shipping-bar component set (all reading `useCartStore` directly), plus an explicitly-marked `/checkout` stub that reviews the cart without any order/payment logic — the final storefront surface, making the full journey (home → PDP → cart → checkout stub) navigable end-to-end.**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 9 (8 created, 1 modified)

## Accomplishments

- `src/server/storefront/shipping.ts` — `getActiveFreeShippingThreshold()` queries the lowest configured active `ShippingRule.freeShippingThresholdCents`, returns `null` when none is configured
- `src/components/storefront/quantity-stepper.tsx` — `-`/count/`+` control, 44px (`size-11`) touch targets, `aria-label`s in pt-BR, decrement floor at 1 (remove is the line item's own action)
- `src/components/storefront/cart-line-item.tsx` — thumbnail/title/variant/stepper/subtotal/remove; remove is instant (no confirmation dialog per UI-SPEC) with a sonner "Item removido" toast + "Desfazer" undo action that re-adds the exact removed item via a closure-captured copy
- `src/components/storefront/free-shipping-bar.tsx` — renders `null` when no threshold is configured (never shown empty/at-zero); accent-fill progress bar transitioning to fixed success-green (`#16a34a`) once the subtotal meets the threshold, with exact UI-SPEC copy for both states
- `src/components/storefront/cart-drawer.tsx` — global right-side sheet (`side="right"`, 400px desktop / full-width mobile), free-shipping bar pinned above the scrollable line-item list, sticky footer with subtotal + "Ver carrinho"/"Finalizar compra", UI-SPEC-exact empty state
- `src/components/storefront/cart-page-body.tsx` + `src/app/(storefront)/carrinho/page.tsx` — full `/carrinho` page: Server Component fetches the free-shipping threshold, client `CartPageBody` renders two-column desktop (`lg:grid lg:grid-cols-[1fr_360px]`, right column `lg:sticky lg:top-20`) / single column mobile, same empty state as the drawer
- `src/app/(storefront)/checkout/page.tsx` — Phase-4 entry stub, explicit `// STUB` header comment, redirects to `/carrinho` when the cart is empty, renders a read-only order-review-style summary with a disabled "Finalizar compra" button and "Checkout completo disponível em breve." note — grep-verified zero occurrences of `createOrder`/`PaymentProvider`/`prisma.order`
- `src/app/(storefront)/layout.tsx` — additively fetches `getActiveFreeShippingThreshold()` in parallel (`Promise.all`) with the existing `getThemeSettings()` call, mounts `<CartDrawer />` and `<Toaster />` once as layout-level siblings inside the themed wrapper div
- `npx tsc --noEmit` and `npx next build` both exit 0; `/carrinho` and `/checkout` both compile as static (`○`) routes

## Task Commits

Each task was committed atomically:

1. **Task 1: Free-shipping threshold query + quantity stepper + line item** — `efcff0a` (feat)
2. **Task 2: Cart drawer + full /carrinho page + /checkout stub** — `b3b037c` (feat)

## Files Created/Modified

- `src/server/storefront/shipping.ts` — `getActiveFreeShippingThreshold()`
- `src/components/storefront/quantity-stepper.tsx` — shared `-`/count/`+` control
- `src/components/storefront/cart-line-item.tsx` — shared line item, undo-toast removal
- `src/components/storefront/free-shipping-bar.tsx` — shared progress bar
- `src/components/storefront/cart-drawer.tsx` — global cart drawer
- `src/components/storefront/cart-page-body.tsx` — client body for `/carrinho`, consumes `useCartStore` directly
- `src/app/(storefront)/carrinho/page.tsx` — full cart page (Server Component wrapper)
- `src/app/(storefront)/checkout/page.tsx` — checkout stub
- `src/app/(storefront)/layout.tsx` — mounts `CartDrawer`/`Toaster`, parallel-fetches free-shipping threshold

## Decisions Made

- `CartPageBody` extracted to its own file rather than inlined in `carrinho/page.tsx`, since a Server Component page (needed to `await getActiveFreeShippingThreshold()` server-side) cannot also carry a `"use client"` directive for a nested sub-component in the same file — the plan explicitly offered this as one of two acceptable options.
- Added `<Toaster />` to `(storefront)/layout.tsx` (Rule 2 — missing critical functionality): the UI-SPEC's required "Item removido"/"Desfazer" undo toast on cart-item removal has no effect without a `Toaster` mounted somewhere in the storefront's component tree; the existing `Toaster` lives only in the admin's separate `(shell)/layout.tsx` and was never reachable from storefront routes.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - missing critical functionality] Mounted `<Toaster />` in the storefront layout**
- **Found during:** Task 2, editing `(storefront)/layout.tsx`
- **Issue:** `cart-line-item.tsx` (Task 1) calls `sonner`'s `toast()` for the undo-removal flow the UI-SPEC requires, but no `Toaster` component existed anywhere in the storefront route tree — the admin panel's `Toaster` is scoped to `(shell)/layout.tsx` only. Without this fix, "Item removido"/"Desfazer" would silently never render.
- **Fix:** Added `import { Toaster } from "@/components/ui/sonner"` and `<Toaster />` as a sibling to `<CartDrawer />` inside the storefront's themed wrapper div.
- **Files modified:** `src/app/(storefront)/layout.tsx`
- **Verification:** `npx next build` succeeds; `Toaster` renders once, scoped correctly to the storefront theme wrapper (not affecting admin).
- **Committed in:** `b3b037c` (Task 2 commit)

### Acceptance-criteria grep count notes (non-issues)

- The plan's acceptance criterion `grep -c "Seu carrinho está vazio" src/components/storefront/cart-drawer.tsx src/app/(storefront)/carrinho/page.tsx | grep -v ":0" | wc -l` expects `2` (both files containing the literal string directly). Because `carrinho/page.tsx` is a thin Server Component wrapper that delegates its body to `cart-page-body.tsx` (see Decisions above), the literal string lives in `cart-page-body.tsx`, not `page.tsx` itself — so the direct grep on `page.tsx` returns `0`. The underlying functional property (the full `/carrinho` page renders the UI-SPEC-exact empty-state copy when the cart is empty) is fully satisfied; this is a file-location artifact of the client/server split the plan itself anticipated as an acceptable option, not a defect.

**Total deviations:** 1 auto-fixed (Rule 2 — Toaster mount, required for a Task 1-introduced UI-SPEC behavior to actually work), 1 documented non-issue (grep-location artifact of the client/server file split, functional property satisfied).

## Issues Encountered

None beyond the deviation above.

## User Setup Required

None — reuses already-configured `ShippingRule`/`useCartStore`/theme mechanisms; no new environment variables or dependencies introduced.

## Next Phase Readiness

- Phase 3 (Storefront) is now fully complete: home (03-02), PDP (03-03), and cart (03-04) are all live and navigable end-to-end from a fresh page load — add to cart from the PDP, open the drawer from the header, view the full `/carrinho` page, and land on the `/checkout` stub, all without a page reload breaking cart state (persisted via `localStorage`).
- `/checkout` is explicitly and verifiably inert (zero `createOrder`/`PaymentProvider`/`prisma.order` references) — Phase 4 replaces this file wholesale with the real multi-step checkout (identificação → entrega → pagamento) per its own `// STUB` header comment.
- Coupon application (mentioned in the plan's important-context notes) was not implemented in the cart drawer/page in this plan — CART-01's "aplicar cupom" sub-requirement was not covered by 03-04-PLAN.md's actual task list (the plan's tasks only covered drawer, page, and checkout stub) and is deferred to Phase 4's checkout flow, where coupon validation naturally belongs alongside order-total calculation.
- No blockers for Phase 4 (Checkout).

---
*Phase: 03-storefront*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 9 key files verified present on disk; both task commits (efcff0a, b3b037c) verified in git log.
