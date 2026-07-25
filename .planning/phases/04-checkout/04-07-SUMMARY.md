---
phase: 04-checkout
plan: 07
subsystem: analytics
tags: [meta-pixel, ga4, tiktok-pixel, nextjs-script, zustand, storefront, checkout]

requires:
  - phase: 02-admin-panel
    provides: "getPixelSettings()/updatePixelSettings() reading/writing pixel IDs through store_settings (plan 02-08)"
  - phase: 03-storefront
    provides: "Home/PDP/cart storefront routes and the PdpInteractive client island (plans 03-01 through 03-04)"
  - phase: 04-checkout
    provides: "Checkout wizard steps 1-4 and the DB-sourced, live-polling thank-you page with ObrigadoStatus owning orderStatus state (plans 04-04/04-05/04-06)"
provides:
  - "trackPageView/trackViewContent/trackAddToCart/trackInitiateCheckout/trackPurchase — vendor-agnostic pixel event dispatchers, no-op safe per unconfigured vendor"
  - "PixelScripts — conditional Meta/GA4/TikTok base loader injection driven exclusively by store_settings IDs"
  - "PageViewTracker — route-change-driven PageView firing, mounted once in the storefront layout"
  - "PurchaseTracker — sessionStorage-deduped Purchase firing, mounted inside ObrigadoStatus"
affects: []

tech-stack:
  added: []
  patterns:
    - "One shared analytics abstraction (pixel-events.ts) dispatches to all three configured vendors from a single call site per event, so touchpoint components never contain vendor-specific code"
    - "next/script with strategy=\"afterInteractive\" and three independent {id && <Script>} conditionals — a vendor's script tag simply never renders when its ID is unset, no fallback/test ID ever used"
    - "Client-side sessionStorage dedupe key per orderId (purchase-tracked-{orderId}) as the v1 Purchase-double-count mitigation, with server-side Conversions API dedup explicitly deferred as documented v1.x scope"

key-files:
  created:
    - src/lib/pixels/pixel-events.ts
    - src/components/pixels/pixel-scripts.tsx
    - src/components/pixels/page-view-tracker.tsx
    - src/components/checkout/purchase-tracker.tsx
  modified:
    - "src/app/(storefront)/layout.tsx"
    - src/components/storefront/pdp-cta.tsx
    - src/components/checkout/identificacao-form.tsx
    - src/components/checkout/obrigado-status.tsx
    - "src/app/(storefront)/checkout/obrigado/[orderId]/page.tsx"

key-decisions:
  - "PurchaseTracker mounted inside obrigado-status.tsx, not the Server Component page.tsx as the plan's action text literally described — ObrigadoStatus (built in plan 04-06) is the client component that already owns the live-updating orderStatus state fed by PaymentStatusPoller's onStatusChange callback; a Server Component page cannot hold that state, so mounting there (same architectural reasoning plan 04-06 itself documented for its own obrigado-status.tsx addition) correctly covers both the already-paid-on-load and transitions-to-paid-while-watching cases with one effect"
  - "TikTok Purchase event mapped to the platform's actual standard name CompletePayment (not a literal 'Purchase' string), matching TikTok Pixel's own funnel-event naming convention, alongside Meta's Purchase and GA4's purchase"
  - "obrigado-status.tsx and its page.tsx caller extended with a new totalCents/order.totalCents prop so PurchaseTracker has the tracked order value without a second Prisma read"

requirements-completed: [PIXEL-02]

duration: 25min
completed: 2026-07-25
---

# Phase 04 Plan 07: Standard Pixel Events Summary

**Meta Pixel/GA4/TikTok base scripts conditionally loaded from admin-configured IDs, with PageView/ViewContent/AddToCart/InitiateCheckout/Purchase firing at their correct storefront and checkout touchpoints, Purchase deduped per order via sessionStorage — closing out PIXEL-02 and Phase 4's full requirement set.**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-07-25
- **Tasks:** 3/3 completed
- **Files modified:** 9 (4 created, 5 modified)

## Accomplishments

- `pixel-events.ts` — five dispatcher functions (`trackPageView`/`trackViewContent`/`trackAddToCart`/`trackInitiateCheckout`/`trackPurchase`), each mapping to Meta (`fbq`), GA4 (`gtag`, using GA4-native event names `view_item`/`add_to_cart`/`begin_checkout`/`purchase`), and TikTok (`ttq.track`) simultaneously, guarded on `typeof window !== "undefined"` and optional-chained on each global so an unconfigured vendor never throws
- `pixel-scripts.tsx` — three fully independent `{id && <Script>}` conditionals injecting each platform's official base loader snippet, with no hardcoded fallback/test pixel ID anywhere
- `page-view-tracker.tsx` — mounted once in `(storefront)/layout.tsx`, fires `trackPageView` on `usePathname()` change, covering every storefront and checkout route including all four wizard steps and the thank-you page
- `(storefront)/layout.tsx` — `getPixelSettings()` added as a third parallel fetch in the existing `Promise.all`, `<PixelScripts>` and `<PageViewTracker>` mounted as new siblings alongside the existing `<CartDrawer>`/`<Toaster>`
- `pdp-cta.tsx` — `trackViewContent` fires once per PDP mount (existing `PdpInteractive` client island, keyed on `product.id`); `trackAddToCart` fires from `handleAdd` using the actually-selected variant's id/price when one is selected, falling back to the base product otherwise
- `identificacao-form.tsx` — `trackInitiateCheckout` fires once on step-1 mount, reading cart subtotal/item-count via the existing `cartSubtotalCents`/`cartItemCount` helpers from `cart-store.ts`
- `purchase-tracker.tsx` + `obrigado-status.tsx` — `trackPurchase` fires exactly once per `orderId` per browser session, guarded by a `sessionStorage.getItem`/`setItem` pair keyed `purchase-tracked-{orderId}`, re-evaluated whenever `orderStatus` changes so both an already-paid initial load and a poller-driven transition to `"paid"` are handled by the same effect without double-firing
- `npx tsc --noEmit` and `npx next build` both pass cleanly after every task

## Task Commits

1. **Task 1: Pixel event helpers + conditional script loading + PageView tracking** - `9f77ab8` (feat)
2. **Task 2: ViewContent (PDP) and AddToCart tracking** - `5fad6a5` (feat)
3. **Task 3: InitiateCheckout and Purchase tracking (with Purchase dedupe guard)** - `e708f46` (feat)

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified

- `src/lib/pixels/pixel-events.ts` - Five vendor-agnostic `track*` dispatchers, `declare global` typing `window.fbq`/`window.gtag`/`window.ttq`
- `src/components/pixels/pixel-scripts.tsx` - Conditional `next/script` injection for Meta/GA4/TikTok base loaders
- `src/components/pixels/page-view-tracker.tsx` - `usePathname()`-driven `trackPageView` firing, no visible output
- `src/components/checkout/purchase-tracker.tsx` - sessionStorage-deduped `trackPurchase` firing, no visible output
- `src/app/(storefront)/layout.tsx` - `getPixelSettings()` added to the parallel fetch; `PixelScripts`/`PageViewTracker` mounted
- `src/components/storefront/pdp-cta.tsx` - `trackViewContent` on mount, `trackAddToCart` inside `handleAdd`
- `src/components/checkout/identificacao-form.tsx` - `trackInitiateCheckout` on step-1 mount
- `src/components/checkout/obrigado-status.tsx` - mounts `PurchaseTracker`, new `totalCents` prop
- `src/app/(storefront)/checkout/obrigado/[orderId]/page.tsx` - passes `order.totalCents` through to `ObrigadoStatus`

## Decisions Made

See `key-decisions` in frontmatter for the `PurchaseTracker` mount-location choice (inside `obrigado-status.tsx`, not the Server Component page), the TikTok `CompletePayment` event-name mapping, and the `totalCents` prop threading.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug avoidance / architectural consistency] Mounted `PurchaseTracker` inside `obrigado-status.tsx` instead of `obrigado/[orderId]/page.tsx`**
- **Found during:** Task 3
- **Issue:** The plan's action text said to mount `<PurchaseTracker orderId={...} orderStatus={...} valueCents={order.totalCents} />` inside the Server Component `page.tsx`, passing the initial server-fetched `order.status`. But plan 04-06 already established that the page is a Server Component that cannot hold the live `orderStatus` state the payment poller updates — that state lives in `obrigado-status.tsx`'s `useState`, updated via `PaymentStatusPoller`'s `onStatusChange` callback. Mounting `PurchaseTracker` in `page.tsx` would only ever see the static initial status and never react to a poller-driven transition to `"paid"` while the customer is watching.
- **Fix:** Mounted `PurchaseTracker` inside `obrigado-status.tsx` instead, passing its own live `orderStatus` state variable. `page.tsx` now passes `order.totalCents` through to `ObrigadoStatus` (new prop) so the tracked value is still sourced from the initial server fetch.
- **Files modified:** `src/components/checkout/obrigado-status.tsx`, `src/app/(storefront)/checkout/obrigado/[orderId]/page.tsx`
- **Verification:** `npx next build` succeeds; `grep -c sessionStorage src/components/checkout/purchase-tracker.tsx` returns 3 (get + set + the guard check); manually traced both the already-paid-on-load and poller-transition-to-paid code paths through `ObrigadoStatus`'s `handleStatusChange`.
- **Committed in:** `e708f46` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 architectural-consistency fix, no scope creep — the plan's own Task 3 instructions explicitly asked for the mount point to be documented against 04-06's actual architecture, which is exactly what this deviation does)
**Impact on plan:** No behavior gap versus the plan's intent ("Purchase fires exactly once per orderId per browser session... correctly handling both immediate-paid and poller-driven-transition-to-paid cases") — the chosen mount point is what makes that exact requirement achievable given 04-06's already-built architecture.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required. Pixel IDs are entered by the admin through the existing `/admin/pixels` form (plan 02-08); when left blank, the corresponding vendor's script simply never loads and its `track*` calls silently no-op.

## Next Phase Readiness

- PIXEL-02 is complete: PageView fires on every storefront/checkout route change; ViewContent fires on PDP load; AddToCart fires once per add-to-cart tap with the correct variant price; InitiateCheckout fires once entering checkout step 1; Purchase fires exactly once per order per browser session.
- This is the final plan of Phase 4 (Checkout) and of the entire v1 roadmap — all 4 phases (01-schema-foundation, 02-admin-panel, 03-storefront, 04-checkout) are now complete.
- No blockers. The only known scope boundary is the deferred server-side Conversions API dedup (documented in the plan's Interfaces section and this summary's key-decisions), which is an explicit v1.x enhancement, not a v1 requirement.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 9 key files verified present on disk; all 3 task commits (9f77ab8, 5fad6a5, e708f46) verified in git log.
