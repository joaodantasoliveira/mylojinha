---
phase: 02-admin-panel
plan: 08
subsystem: admin
tags: [nextjs-server-actions, prisma-aggregation, react-hook-form, sonner, store-settings]

requires:
  - phase: 01-schema-foundation
    provides: Prisma schema (Order/OrderItem/ProductVariant), store_settings cache mechanism (getStoreSettings/updateStoreSettings)
  - phase: 02-admin-panel
    provides: "Admin shell/auth (02-01), isLowStock helper (02-03), formatMoneyBRL (02-01)"
provides:
  - "Pixel/tracking ID configuration (Meta Pixel, GA4, TikTok) writable without deploy via store_settings"
  - "Dashboard metrics aggregation (sales today/month, AOV, top products, pending orders, low stock)"
  - "/admin dashboard page replacing the plan 02-01 placeholder"
affects: [03-storefront (pixel IDs will be read and injected into storefront pages)]

tech-stack:
  added: []
  patterns:
    - "getPixelSettings()/updatePixelSettings() live in the same file (src/server/settings/update-pixels.ts) as a paired read/write module built directly on the existing getStoreSettings/updateStoreSettings mechanism, avoiding a parallel settings path"
    - "Dashboard metrics computed with Promise.all of independent Prisma aggregate/groupBy/count calls rather than sequential awaits, minimizing latency for a page with 5 independent queries"

key-files:
  created:
    - src/lib/validations/pixels.ts
    - src/server/settings/update-pixels.ts
    - src/server/dashboard/metrics.ts
    - src/app/admin/(shell)/pixels/page.tsx
    - src/components/admin/pixel-form.tsx
  modified:
    - src/app/admin/(shell)/page.tsx

key-decisions:
  - "isLowStock imported from src/lib/stock.ts (its actual location per plan 02-03's decision), not src/server/products/variants.ts as the plan's interfaces section stated — plan 02-03 explicitly documented this location to keep the helper importable from client components without pulling Prisma into the bundle"
  - "Pixel ID fields validated as plain optional strings (no format regex) since Meta/GA4/TikTok pixel ID formats vary and are opaque to this app; Phase 3 will inject whatever string is configured verbatim"

requirements-completed: [PIXEL-01, DASH-01]

duration: 20min
completed: 2026-07-25
---

# Phase 02 Plan 08: Pixel/Tracking Config & Dashboard Metrics Summary

**Pixel ID configuration (Meta/GA4/TikTok) persisted through the existing store_settings mechanism, and a dashboard replacing the placeholder with real Prisma-aggregated sales/AOV/top-products/pending-orders/low-stock metrics.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 6 (5 created, 1 modified)

## Accomplishments
- `updatePixelSettings`/`getPixelSettings` Server Actions read/write the three pixel IDs through the Phase 1 `store_settings` mechanism (`updateStoreSettings`/`getStoreSettings`), with no parallel settings path
- `getDashboardMetrics()` aggregates sales today/this month, average order value, top 5 products by units sold, pending order count, and low-stock variant count via parallelized Prisma `aggregate`/`groupBy`/`count` calls — all correctly resolving to zero/empty against the current empty-order seed data
- `/admin/pixels` renders a form (Meta Pixel ID, GA4 Measurement ID, TikTok Pixel ID) with the exact UI-SPEC CTA copy ("Salvar configuração de pixels") and save-confirmation toast
- `/admin` dashboard replaces the plan 02-01 placeholder with real metric cards — "Vendas hoje" as the Display-size (24px/600) primary focal metric in the sole blue-600 accent per UI-SPEC, "Pedidos pendentes"/"Produtos com estoque baixo" in amber per the UI-SPEC warning-color rule, and a ranked "Produtos mais vendidos" list
- `npx tsc --noEmit` and `npx next build` both pass cleanly

## Task Commits

1. **Task 1: Pixel settings Server Action + dashboard metrics aggregation** - `b8ddf3a` (feat)
2. **Task 2: Pixel form and dashboard page** - `c94482b` (feat)

**Plan metadata:** (this commit, see below)

## Files Created/Modified
- `src/lib/validations/pixels.ts` - `pixelSettingsSchema` (optional metaPixelId/ga4Id/tiktokPixelId)
- `src/server/settings/update-pixels.ts` - `getPixelSettings()`/`updatePixelSettings()` built on the existing store_settings mechanism
- `src/server/dashboard/metrics.ts` - `getDashboardMetrics()` aggregating Order/OrderItem/ProductVariant data
- `src/app/admin/(shell)/pixels/page.tsx` - Server Component rendering `<PixelForm>` with current values
- `src/components/admin/pixel-form.tsx` - client react-hook-form for the three pixel IDs
- `src/app/admin/(shell)/page.tsx` - dashboard page replaced with real metrics (was the plan 02-01 placeholder)

## Decisions Made
- Reused `isLowStock` from `src/lib/stock.ts` (established in plan 02-03) rather than the plan interfaces section's stated `src/server/products/variants.ts` path — that file cannot host it since it's a `"use server"` module restricted to async exports; `src/lib/stock.ts` is the actual, documented shared location
- Pixel ID inputs are plain optional strings with no platform-specific format validation, since exact ID formats differ across Meta/GA4/TikTok and this app treats them as opaque pass-through values for Phase 3's storefront injection

## Deviations from Plan

None — plan executed as written, aside from following the codebase's actual (already-decided) `isLowStock` import path instead of the plan's interfaces-section path, which is not a functional deviation (same function, correct location per prior plan's decision).

## Issues Encountered
None.

## User Setup Required

None - no external service configuration required. (Pixel IDs are entered by the admin through the UI, not env vars.)

## Next Phase Readiness
- Phase 3 (storefront) can read `pixels.metaPixelId`/`pixels.ga4Id`/`pixels.tiktokPixelId` via `getStoreSettings()` and inject the corresponding tracking scripts client-side
- Dashboard metrics will populate with real numbers once Phase 4 checkout produces orders — no further schema/aggregation work needed
- This was the final plan (02-08) delivering PIXEL-01/DASH-01, completing Phase 2's admin panel scope per ROADMAP

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 6 key files verified present; both task commits (b8ddf3a, c94482b) verified in git log.
