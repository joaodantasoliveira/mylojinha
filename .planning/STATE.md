---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: verifying
stopped_at: Completed 03.2-09-PLAN.md
last_updated: "2026-08-11T18:11:42.656Z"
last_activity: 2026-08-11
progress:
  total_phases: 8
  completed_phases: 6
  total_plans: 37
  completed_plans: 37
  percent: 75
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-07-24)

**Core value:** O dono da loja consegue cadastrar produtos e configurar a aparência da loja sem tocar em código, e o cliente consegue completar uma compra do zero até o pagamento (Pix ou cartão) dentro do próprio site, sem fricção.
**Current focus:** Phase 03.2 — Multi-Theme Storefront System

## Current Position

Phase: 03.2 (Multi-Theme Storefront System) — EXECUTING
Plan: 9 of 9
Status: Phase complete — ready for verification
Last activity: 2026-08-11

Progress: [██████████] 100%

## Performance Metrics

**Velocity:**

- Total plans completed: 0
- Average duration: - min
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**

- Last 5 plans: none yet
- Trend: N/A

*Updated after each plan completion*
| Phase 01 P01 | 20min | 3 tasks | 12 files |
| Phase 01 P02 | 15min | 2 tasks | 2 files |
| Phase 01 P03 | 8min | 3 tasks | 5 files |
| Phase 02 P01 | 45min | 3 tasks | 22 files |
| Phase 02 P02 | 25min | 2 tasks | 6 files |
| Phase 02 P03 | 40min | 3 tasks | 25 files |
| Phase 02 P05 | 30min | 2 tasks | 8 files |
| Phase 02 P06 | 35min | 2 tasks | 19 files |
| Phase 02 P07 | 25min | 2 tasks | 8 files |
| Phase 02 P08 | 20min | 2 tasks | 6 files |
| Phase 02 P09 | 20min | 2 tasks | 5 files |
| Phase 02 P10 | 30min | 2 tasks | 12 files |
| Phase 02 P04 | 20min | 2 tasks | 5 files |
| Phase 03 P01 | 35min | 3 tasks | 9 files |
| Phase 03 P02 | 45min | 3 tasks | 7 files |
| Phase 03 P03 | 30min | 3 tasks | 8 files |
| Phase 03 P04 | 25min | 2 tasks | 9 files |
| Phase 04 P01 | 25min | 2 tasks | 5 files |
| Phase 04 P02 | 26min | 2 tasks | 8 files |
| Phase 04 P03 | 20min | 1 tasks | 3 files |
| Phase 04-checkout P04 | resumed | 3 tasks | 10 files |
| Phase 04-checkout P05 | 13min | 3 tasks | 11 files |
| Phase 04-checkout P06 | 35min | 2 tasks | 9 files |
| Phase 04-checkout P07 | 25min | 3 tasks | 9 files |
| Phase 03.1 P01 | 40min | 2 tasks | 8 files |
| Phase 03.1 P02 | 9min | 3 tasks | 7 files |
| Phase 03.1 P03 | 12min | 3 tasks | 4 files |
| Phase 03.1 P04 | 20min | 2 tasks | 5 files |
| Phase 03.2 P01 | 25min | 2 tasks | 8 files |
| Phase 03.2 P02 | 5min | 2 tasks | 4 files |
| Phase 03.2 P03 | 12min | 1 tasks | 1 files |
| Phase 03.2 P04 | 12min | 2 tasks | 4 files |
| Phase 03.2 P05 | 8min | 1 tasks | 2 files |
| Phase 03.2 P06 | 10min | 1 tasks | 1 files |
| Phase 03.2 P07 | 10min | 2 tasks | 2 files |
| Phase 03.2 P08 | 23min | 3 tasks | 7 files |
| Phase 03.2 P09 | 40min | 3 tasks | 18 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Roadmap: Build order is schema → admin → storefront → checkout, per explicit user request, confirmed sound by architecture research.
- Roadmap: `store_settings` cached-read mechanism (`getStoreSettings()` + `revalidateTag`) is a Phase 1 deliverable, not deferred to the theme editor phase, so no-deploy theming works from the start.
- Roadmap: `PaymentProvider` interface + mock adapter is built as the first plan of Phase 4, before checkout UI, decoupling payment logic from checkout screens per user's explicit deferral of the real gateway choice.
- Pending: Auth framework — Better Auth recommended by research over NextAuth (maintenance mode) or hand-rolled JWT; PROJECT.md constraints already reflect Better Auth, confirm before Phase 2 execution.
- [Phase 01-01]: Prisma 7.9 requires datasource connection config in prisma.config.ts, not schema.prisma; DIRECT_URL used there for CLI/migrate — Upstream Prisma CLI hard-error P1012 on url/directUrl in schema.prisma datasource block
- [Phase 01-02]: Prisma 7 config-based CLI reads seed command from prisma.config.ts migrations.seed field, not package.json prisma.seed — Task 2 npx prisma db seed failed until migrations.seed was added to prisma.config.ts
- [Phase 01-03]: revalidateTag(tag, { expire: 0 }) used instead of single-arg form — Next.js 16 requires a second profile argument to revalidateTag; { expire: 0 } gives immediate-expiration semantics needed for write-then-read cache verification
- [Phase 01-03]: Standalone verification scripts build their own Prisma client instead of importing the app singleton — src/server/db/prisma.ts is guarded by import "server-only", unresolvable outside Next's bundler under plain tsx/node; mirrors the pattern already established by prisma/seed.ts in plan 01-02
- [Phase 02-01]: Better Auth CLI schema generation run against a temporary standalone config (deleted after use) because auth.ts imports the server-only-guarded Prisma singleton, unresolvable by the CLI's plain Node loader
- [Phase 02-01]: scripts/create-admin.ts uses its own offline betterAuth instance with disableSignUp: false (never exposed over HTTP) to seed the single admin account; the real app instance (auth.ts) keeps disableSignUp: true
- [Phase 02-02]: R2 client reads R2_ENDPOINT and R2_PUBLIC_URL directly from env instead of deriving endpoint from R2_ACCOUNT_ID — Matches the already-configured, live-tested .env.local values; avoids introducing a second unused env var path
- [Phase 02-03]: isLowStock() lives in src/lib/stock.ts, not src/server/products/variants.ts — a file-level "use server" module can only export async functions, and the client-side variant table needs to import this pure comparison helper directly without pulling Prisma into the browser bundle
- [Phase 02-03]: Category/status selects use native HTML <select>/checkbox controls instead of the shadcn Select primitive — this repo's shadcn kit wraps Base UI (not Radix), and native controls avoid that integration risk while still satisfying the UI-SPEC form convention
- [Phase 02-05]: Added /admin/categorias/nova, /admin/categorias/[id], /admin/colecoes/nova, /admin/colecoes/[id] create/edit routes beyond the plan's explicit file list — Mirrors the create/edit page split established by plan 02-03's product CRUD; CategoryForm/CollectionForm need real routes to save via router.push (Rule 2 - missing critical functionality)
- [Phase 02-06]: Added /admin/cupons/novo, /admin/cupons/[id], /admin/frete/novo, /admin/frete/[id] create/edit routes beyond the plan's explicit file list — mirrors the create/edit page split established by plans 02-03/02-05 (Rule 2 - missing critical functionality)
- [Phase 02-06]: Validity window built as two independent single-date Popover+Calendar pickers (startsAt/expiresAt) rather than DayPicker range mode — simpler to bind to two separate react-hook-form fields
- [Phase 02-07]: /admin/pedidos accepts an optional ?customerId= filter wired from the customer list order-count link, so CUST-01's order-history requirement is satisfied without a dedicated customer-detail page
- [Phase 02-07]: ORDER_STATUS_TRANSITIONS is exported as an advisory-only map, not enforced server-side, since updateOrderStatus is the manual admin-override path distinct from the future Phase 4 webhook handler
- [Phase 02-08]: isLowStock imported from src/lib/stock.ts (not src/server/products/variants.ts as the plan interfaces section stated) for dashboard low-stock count, matching plan 02-03's established shared-helper location
- [Phase 02-09]: fontFamily normalized case-insensitively in getThemeSettings() (fallback geist) since Phase 1 seed data stores theme.fontFamily as capitalized Inter, not the lowercase THEME_FONT_OPTIONS enum
- [Phase 02-09]: Logo/favicon upload implemented inline in theme-form.tsx via POST /api/admin/uploads + PUT, since no product-image-uploader.tsx component exists in the repo to reuse as the plan intended
- [Phase 02-10]: Added /admin/aparencia/banners/novo, /admin/aparencia/banners/[id] create/edit routes beyond the plan's explicit file list — mirrors the create/edit page split established by plans 02-05/02-06/02-08 (Rule 2 - missing critical functionality)
- [Phase 02-10]: Installed @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities (STACK.md-recommended but not yet installed by any prior plan) — required for the home-layout composer's drag-reorder UI, the first reorder surface in the admin panel
- [Phase 02-10]: Banner scheduling built as two independent single-date Popover+Calendar pickers (startsAt/endsAt), matching the coupon form's validity-window pattern (plan 02-06) rather than a date-time range component
- [Phase 02-04]: Reused presigned-upload-then-PUT pattern from theme-form.tsx/banner-form.tsx and the already-installed @dnd-kit packages from plan 02-10 for product image upload/reorder — no new upload or drag libraries introduced, only react-easy-crop added for cropping
- [Phase 03-01]: Kept Geist's next/font variable as --font-sans (not renamed to --font-geist as the plan's literal code sample suggested) so the admin panel's existing font-sans usage keeps resolving unmodified; storefront's FONT_VAR_MAP geist option maps to var(--font-sans) instead of a duplicate variable — Rule 1 bug-prevention fix in the shared root layout.tsx
- [Phase 03-01]: Installed zustand and nuqs (STACK.md-recommended, not yet installed by any prior phase) for the cart store and future filter/sort URL state
- [Phase 03-02]: FilterSheet mounted once as a layout sibling (not twice for mobile-trigger + desktop-sidebar) to avoid double-mounting a client component with its own Sheet dialog and nuqs hooks
- [Phase 03-02]: getHomeSectionsData applies documented, non-fabricated per-type defaults since the admin's home-layout composer (02-10) does not yet capture per-section content config
- [Phase 03-03]: VariantSelector/resolveVariant made generic over the variant shape so the PDP can pass full StorefrontProductDetail variants (priceCents/sku) through onVariantChange while the pure resolution logic stays testable against a minimal SelectableVariant shape
- [Phase 03-03]: Comprar agora routes to /checkout per the plan's explicit instruction, a route Phase 4 owns building; no checkout logic implemented in this plan
- [Phase ?]: [Phase 03-04] CartPageBody extracted to its own client file since carrinho/page.tsx (Server Component) awaits getActiveFreeShippingThreshold() server-side and cannot also carry a use client directive in the same file
- [Phase ?]: [Phase 03-04] Mounted Toaster in (storefront)/layout.tsx (Rule 2) since cart-line-item.tsx's undo-toast on removal had no Toaster anywhere reachable from storefront routes
- [Phase ?]: [Phase 03-04] Coupon application in cart deferred to Phase 4 checkout - not covered by this plan's actual task list despite being mentioned in prior planning notes
- [Phase 04-01]: Card providerPaymentId encodes its synchronously-decided outcome (mock_card_{approved|rejected}_{epochMs}_{suffix}); getPaymentStatus reads it back verbatim and never re-derives status from elapsed time, preventing a declined card from silently flipping to approved
- [Phase 04-01]: NormalizedPaymentStatus includes expired even though the DB PaymentStatus enum does not; later plans must map expired -> rejected at the persistence boundary while the UI derives expired independently from PixCharge.expiresAt
- [Phase 04-02]: server-only package installed and aliased to a Vitest no-op stub since Next's bundler-level resolution of bare 'server-only' imports doesn't apply under plain Vitest/Node resolution
- [Phase 04-02]: validateCoupon accepts an optional Prisma tx client param so it can be reused atomically inside 04-03's order-creation transaction
- [Phase ?]: [Phase 04-03]: mapNormalizedToDbStatus lives in create-order.ts, exported for plan 04-06's webhook handler to reuse directly rather than a new shared file
- [Phase ?]: [Phase 04-03]: ORDER_STATUS_FORWARD_MAP is a new strict sibling to Phase 2's advisory-only ORDER_STATUS_TRANSITIONS; the Phase 2 admin map was left unmodified
- [Phase ?]: checkout-store.ts persists to sessionStorage (not localStorage) since it accumulates guest PII, reducing exposure window vs. cart's longer-lived storage
- [Phase ?]: entrega-form.tsx requires checkout-store.shipping to be set before advancing to payment; shows inline guard message if the customer submits before the shipping-cost lookup resolves
- [Phase 04-05]: checkout-store.ts extended with an additive cardToken field so the tokenized card credential carries from Step 3 to Step 4 without re-collection
- [Phase 04-05]: create-order.ts's use server directive replaced with server-only since Next.js requires every export of a use server file reachable from the client bundle to be async; createOrder is only ever invoked from submit-order-action.ts and tests
- [Phase 04-checkout]: handleWebhookEvent is the single shared idempotent handler (PaymentEvent unique-constraint insert-first, forward-only PaymentStatus map, rawPayload merge-not-overwrite) called by both the webhook route and the reconciliation poll
- [Phase 04-checkout]: regeneratePixChargeAction reuses the same Payment row for a fresh Pix charge, never creating a new row
- [Phase 04-checkout]: Added src/components/checkout/obrigado-status.tsx (not in plan's files_modified) as the client state owner the poller's callback-driven architecture required
- [Phase ?]: [Phase 04-07]: PurchaseTracker mounted inside obrigado-status.tsx (not the Server Component page.tsx) since that client component already owns the live orderStatus state driven by the payment poller's callback
- [Phase ?]: [Phase 04-07]: Client-side sessionStorage dedupe key per orderId chosen as the v1 Purchase double-count mitigation; server-side Conversions API dedup deferred as documented v1.x scope, not required by PIXEL-02
- [Phase ?]: [Phase 03.1-01]: Named exports used for AnnouncementStrip/PaymentTrustLine/AnnouncementStripClient instead of plan's literal default-export wording, matching existing storefront component convention (Header/Footer/CartDrawer)
- [Phase 03.1-02]: deriveSecondImageUrl filters the cover image by object reference (matching deriveImageUrl's own no-isCover-fallback selection logic) rather than by id, keeping the two helpers symmetric
- [Phase 03.1-03]: SizeGuideModal uses a default export (as the plan literally specified), coexisting with PaymentTrustLine's named-export convention from 03.1-01 — both styles now used, matched per source file
- [Phase 03.1-04]: No deviations — plan executed exactly as written; consumed the existing named-export PaymentTrustLine from 03.1-01 in both cart-drawer.tsx and cart-page-body.tsx, completing Phase 3.1 (Storefront Visual Redesign) and milestone v1.0 (5/5 phases, 28/28 plans)
- [Phase 03.2-01]: theme-form.tsx zodResolver cast to Resolver<ThemeInput> to bridge a type-level-only divergence from themeSchema's new preset field using z.enum().default() (Rule 3 - blocking issue, no runtime behavior change)
- [Phase 03.2-02]: No deviations - plan executed exactly as written, including revised grep-count acceptance criteria (getThemeSettings/getContrastTextColor == 2)
- [Phase 03.2-03]: No deviations - plan executed exactly as written; banners[0] ?? null reproduces getActiveBanner()'s singular-selection semantics, old banner.tsx/editorial-spotlight.tsx left untouched
- [Phase 03.2-04]: No deviations - plan executed exactly as written; old product-card.tsx/product-grid.tsx/filter-sheet.tsx/home-sections.tsx verified byte-for-byte unchanged, full test suite (57/57) and production build both pass
- [Phase 03.2-07]: No code deviations - plan executed per literal action code; Task 1's handleAdd==5 grep acceptance criterion was a stale/inconsistent plan-authoring artifact (JSX moved to pdp-layout.tsx per the plan's own Task 1 instructions), not a defect - documented in SUMMARY, no code change needed
- [Phase 03.2-09]: Page-level cutover to getActiveThemeComponents() completed for layout.tsx/page.tsx/produto/[slug]/page.tsx/carrinho/page.tsx; 14 pre-relocation storefront component files deleted; Phase 3.2 (Multi-Theme Foundation) closed out

### Pending Todos

None yet.

### Blockers/Concerns

- Payment gateway (Mercado Pago/Pagar.me/Asaas) not yet chosen — Phase 4 uses a mock adapter only; real gateway integration (webhook shape, tokenization, installment fees) is v2 (PAY-V2-01) and needs dedicated research once chosen.
- Stock reservation strategy (reserve-on-checkout-start vs decrement-on-payment-confirmed) needs an explicit decision during Phase 1/4 schema and checkout design — flagged by research, not yet resolved.

## Deferred Items

Items acknowledged and carried forward from previous milestone close:

| Category | Item | Status | Deferred At |
|----------|------|--------|-------------|
| *(none)* | | | |

## Session Continuity

Last session: 2026-08-11T18:11:42.506Z
Stopped at: Completed 03.2-09-PLAN.md
Resume file: None
