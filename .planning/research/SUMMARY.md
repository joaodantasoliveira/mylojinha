# Project Research Summary

**Project:** Minha Loja (nome provisório)
**Domain:** Brazilian D2C e-commerce platform — custom admin panel + storefront + own checkout (Pix/card), single-owner, ~200-SKU catalog, paid-traffic acquisition
**Researched:** 2026-07-24
**Confidence:** MEDIUM-HIGH

## Executive Summary

Minha Loja is a self-built alternative to Shopify/Nuvemshop/VTEX-style SaaS: a single Next.js repo containing a protected admin back-office and a public storefront with its own checkout (no third-party redirect), targeting a small (~200 product) catalog driven entirely by paid traffic (Meta/Google/TikTok Ads). Research across stack, features, architecture, and pitfalls converges strongly: this is a well-understood problem shape (the feature set matches Nuvemshop/Tray/Yampi/Shopify patterns almost 1:1) with two genuinely hard parts — the own-checkout/payment integration and the "edit theme/banners with zero deploy" requirement — both of which have established, well-documented solution patterns (Next.js `revalidateTag` for instant cache invalidation; gateway-agnostic `PaymentProvider` adapter interface with a first-class mock adapter).

The recommended approach is: build on Next.js 16 (App Router, RSC) + Prisma 7 (driver-adapter required) + Supabase Postgres (pooled connection string) + Cloudflare R2, exactly as the user already decided, then layer in Better Auth for admin login (see decision flag below), Zustand for cart state, react-hook-form + Zod for all forms, Tiptap for rich text, and `@dnd-kit` for drag-reordering. Model the database with variant-level stock and order-item price snapshots from day one (retrofitting this later is the single most expensive schema mistake), keep `store_settings` as key-value rows (not one JSON blob) for safe partial updates, and design the `PaymentProvider` interface around domain concepts (normalized status enum, QR/copy-paste shape, installment options) rather than any one gateway's shape — with a fully-simulated mock adapter (pending→approved, declined, expired) built before checkout UI, so checkout can be built and tested end-to-end before a gateway is chosen.

The dominant risk cluster is checkout correctness under real paid-traffic load: webhook duplication/out-of-order delivery, stock-decrement race conditions on hot/low-stock SKUs, Prisma/Supabase connection exhaustion on serverless, PCI exposure if card tokenization isn't delegated to the gateway's SDK, and theme-cache staleness undermining the "no-code, instant" promise. All five have concrete, well-documented mitigations (idempotent webhook table with unique constraint, atomic conditional `updateMany` stock decrements, pooled `DATABASE_URL` + Prisma singleton, gateway-hosted tokenization fields, cache-tag + `revalidateTag` + `router.refresh()`). None of these are exotic — they just have to be designed in at the schema/architecture stage, not patched in after launch.

## Key Findings

### Recommended Stack

Core stack is already decided by the user (Next.js 16, TypeScript, Tailwind 4, Prisma 7, Supabase Postgres, Cloudflare R2, Vercel) and research confirms all of these are solid, current choices — notably Prisma 7 now **requires** a driver adapter (`@prisma/adapter-pg`) with no default engine, and Tailwind v4's CSS-first `@theme` model is a natural fit for DB-driven runtime theming via CSS custom properties. Supporting libraries: Zustand (cart state), react-hook-form + Zod (all forms/validation, shared client/server schema), Tiptap (rich text product descriptions), `@dnd-kit` (drag-reorder images/banners — never `react-beautiful-dnd`, which is deprecated), `react-easy-crop` (image crop), `@aws-sdk/client-s3` + presigned URLs (R2 upload), `sharp` (server-side image optimization), ViaCEP (free public CEP lookup, no SDK needed) with a fixed-rate shipping table for v1 (Melhor Envio/SuperFrete as the later real-carrier evolution, not Correios directly).

**Core technologies:**
- Next.js 16 (App Router, RSC, Turbopack stable) — SSR/ISR for fast PDPs, Server Actions/Route Handlers for admin mutations and payment webhooks
- Prisma 7 + `@prisma/adapter-pg` over Supabase Postgres (pooled connection string) — type-safe data layer; driver adapter is now mandatory
- Tailwind CSS 4 (`@theme` + CSS variables) — the mechanism that makes DB-driven, no-redeploy theming possible
- Zustand + react-hook-form + Zod — cart state and all form/validation logic, one schema reused client- and server-side
- Cloudflare R2 (S3-compatible, zero egress) via presigned uploads — image-heavy storefront without routing bytes through Vercel functions

**Decision point flagged by research — Authentication:** PROJECT.md's stated constraint is "NextAuth (ou JWT)". Stack research found that as of early 2026, **Auth.js/NextAuth has entered maintenance mode** (its team merged into Better Auth's stewardship; NextAuth now receives only security patches, no new features), and NextAuth v5 has been in beta for over a year with no GA date. Multiple independent 2026 sources recommend **Better Auth** as the current standard replacement for new builds. This is a genuine deviation from what the user specified and **must be surfaced as an explicit decision, not silently substituted** — options are: (a) Better Auth (recommended for a greenfield 2026 build), (b) NextAuth v4 stable/maintenance-mode (if the user wants to stick with their stated default), or (c) a hand-rolled JWT/session flow via `jose` (legitimate given single-admin-user scope, arguably simpler than either framework). All three are viable; the roadmapper/plan-check step should flag this for explicit user confirmation before the admin-auth phase is built.

### Expected Features

Feature landscape is stable and converged across Nuvemshop/Tray/Yampi/Shopify+BR-payment-apps — this is not a novel product category.

**Must have (table stakes):**
- Authenticated single-owner admin, product CRUD with variants + per-variant stock + multi-image, categories/collections, theme + banner + section-based home editor (all explicit PROJECT.md requirements), order management with manual status/tracking, customer lookup, coupons, fixed-rate shipping config, pixel/tracking config (Meta/GA4/TikTok) — non-negotiable given 100% paid-traffic acquisition
- Storefront: home with filters/sorting, PDP (gallery, variant selector, stock, buy-now + add-to-cart, related products), cart (drawer + page), checkout (guest, CEP autofill, Pix + card w/ installments, live-status thank-you page), mobile-first + optimized images

**Should have (competitive, cheap to add alongside P1 work):**
- Sticky mobile add-to-cart bar (8-15% mobile lift, pure frontend)
- Free-shipping progress bar in cart
- Real social proof / recent-purchase signals (real data only — fake urgency is a CDC legal risk)
- Coupon auto-apply from URL/UTM, one-click "Buy Now"

**Defer (v1.x / v2+):**
- Abandoned cart recovery, post-purchase upsell, A/B-testable home sections, real carrier shipping API — all v1.x, triggered by actual usage data
- Loyalty/points, multi-user RBAC, full in-admin BI, i18n, marketplace/multi-vendor, native app — explicitly out of scope per PROJECT.md and confirmed as premature by research

### Architecture Approach

Single Next.js repo, split via route groups (`(storefront)` vs `admin/`) with middleware-based auth boundary — not separate deployables; both sides share the same Prisma client, `store_settings` cache, and product/order data, and splitting now would add infra overhead with no real benefit at this scale (1 admin user, 1 store, ~200 SKUs).

**Major components:**
1. **`store_settings` service** — key-value table (not a JSON blob) read through one cached, tagged accessor (`getStoreSettings()` + `unstable_cache`), invalidated via `revalidateTag` on admin save; this is the single mechanism behind theme/banner/layout editing without redeploy, and it must be a **Phase 1 (schema) deliverable**, not bolted on later.
2. **`PaymentProvider` abstraction** — interface + adapter factory (`MockAdapter` now, `MercadoPagoAdapter`/etc. later) isolating all gateway-specific logic (webhook shape, tokenization, installment math) inside `server/payments/*`; checkout code only ever calls the interface, never branches on provider name.
3. **Order/Checkout service** — transactional `createOrder` that atomically re-validates and decrements stock, then hands off to the payment adapter; webhook handler and thank-you polling endpoint both read the same normalized status enum/state machine.
4. **Admin vs Storefront (route groups + middleware)** — peers over a shared DB, not caller/callee; admin writes settings/products/orders, storefront reads them, `revalidateTag` is the synchronization point.

Suggested schema shape (HIGH confidence, standard e-commerce modeling): `Product` -> `ProductVariant` (stock lives here) -> `ProductImage`; `Category`/`Collection` via many-to-many join; `Order`/`OrderItem` (price/name snapshotted at purchase time) separate from `Payment` (one-to-many, keeps `rawPayload` for audit/debugging); `StoreSetting` as flat key-value rows.

### Critical Pitfalls

1. **Webhook duplication/out-of-order delivery** — payment gateways deliver at-least-once, unordered. Persist every webhook event by provider event ID with a unique constraint (idempotency guard), model order status as a forward-only state machine, and never trust webhook-only status — expose a polling/reconciliation path too.
2. **Stock decrement race conditions** — never do read-then-write for stock; use one atomic conditional `UPDATE`/Prisma `updateMany` (`WHERE stock >= qty`) and treat 0-rows-affected as out-of-stock; wrap multi-item cart decrements in a single transaction (all-or-nothing).
3. **Stale `store_settings` cache undermining the "instant, no-deploy" theme promise** — tag every settings/theme/banner fetch, call `revalidateTag` immediately on admin save, and verify propagation in an incognito/second session, not just the admin's own browser.
4. **Leaky `PaymentProvider` abstraction** — design around domain concepts (normalized status enum, QR/copy-paste shape, `getInstallmentOptions`) not one gateway's shape; the mock adapter must simulate pending/approved/declined/expired realistically, or the "abstraction" won't actually prevent a rewrite when the real gateway is chosen.
5. **Prisma/Supabase connection exhaustion under serverless load** — first real bottleneck to appear, and it appears exactly during a successful ad campaign spike. Use Supabase's pooled connection string (PgBouncer/Supavisor, port 6543) for runtime, direct URL only for migrations, and a Prisma client singleton — get this right in the schema/setup phase, not as a hotfix.

(Additional flagged pitfalls: custom checkout PCI exposure if card tokenization isn't delegated to the gateway's SDK; chargeback/anti-fraud data gaps if IP/device/tracking metadata isn't captured at order time; ViaCEP treated as guaranteed-uptime with no manual-entry fallback; slow LCP/heavy client JS directly taxing paid-traffic ROAS.)

## Implications for Roadmap

Based on combined research, the user's own requested macro-order (schema -> admin -> storefront -> checkout) is architecturally sound and confirmed by research — the key refinement is which cross-cutting mechanisms must be seeded early rather than deferred to their "obvious" phase.

### Phase 1: Schema & Foundation
**Rationale:** Every other phase reads/writes through this; retrofitting variant-level stock or `store_settings`-as-blob later is the single most expensive mistake identified in research.
**Delivers:** Prisma schema (Product/Variant/Image, Category/Collection, Order/OrderItem/Payment, Coupon, ShippingConfig, StoreSetting as key-value), migrations, seed script, Prisma singleton + pooled `DATABASE_URL`/direct `DIRECT_URL` setup, the `getStoreSettings()` cached-read mechanism (even before the admin write-UI exists).
**Addresses:** Data-model requirements underlying nearly every feature in FEATURES.md.
**Avoids:** Pitfall 7 (connection exhaustion — must be right from the first deploy), the "variants bolted on later" schema mistake, and pre-seeds the fix for Pitfall 3 (stale settings cache) by having the tagged-read mechanism exist from day one.

### Phase 2: Admin Panel
**Rationale:** Needs schema; storefront (Phase 3) needs real admin-produced data to be meaningfully built against.
**Delivers:** Auth (decision needed — see flag below) + middleware protecting `/admin`; Products/Variants -> Categories/Collections -> Theme/Banners/Home-layout editor (write side, on top of Phase 1's read side, with `revalidateTag` wired in immediately) -> Shipping config -> Coupons -> Orders (read-only initially, no real orders yet) -> Customers -> Dashboard metrics -> Pixel/tracking ID fields.
**Uses:** Better Auth (or NextAuth v4 / hand-rolled JWT per decision), Tiptap, react-easy-crop, `@dnd-kit`, R2 signed-upload Route Handler (built once, reused for products + banners).
**Implements:** `store_settings` write path, admin/auth middleware boundary.

### Phase 3: Storefront
**Rationale:** Needs schema + `store_settings` read/theme mechanism + admin-produced data (or seed data) to render against.
**Delivers:** Home (theme + banners + featured products) -> PLP/category with filters -> PDP (gallery, variant selector, buy-now/add-to-cart, sticky mobile CTA) -> Cart (drawer + page, free-shipping progress bar). Decide the cart->checkout data-contract now even though checkout is built later.
**Addresses:** All storefront table-stakes + the two cheap high-leverage differentiators (sticky ATC bar, free-shipping bar).
**Avoids:** Pitfall 9 (slow LCP/heavy JS) — image pipeline (`next/image`, WebP at upload, `priority` on LCP image) and Server-Component rendering of above-fold content must be built in, not retrofitted.

### Phase 4: Checkout
**Rationale:** Highest-risk, highest-complexity piece; benefits from cart, shipping config, and order-management UI already existing and stable. Build `PaymentProvider` interface + Mock adapter *before* the multi-step checkout UI so UI is built against a stable, realistic contract (including declined/expired/pending states).
**Delivers:** `PaymentProvider` interface + Mock adapter -> transactional order-creation (atomic stock re-validation/decrement) -> checkout steps (identificação/entrega/pagamento with ViaCEP + manual fallback) -> webhook route (idempotent, signature-verified, per-provider) -> thank-you page with polling -> coupon enforcement at server-side total recalculation.
**Addresses:** The core conversion event; closes the loop back to Phase 2's order-management screens (re-verify against real data shapes).
**Avoids:** Pitfalls 1, 2, 4, 5, 6, 8 (webhook idempotency, stock races, leaky abstraction, PCI exposure, chargeback data gaps, ViaCEP SPOF) — this phase concentrates nearly all critical pitfalls from research and should not be rushed or compressed.

### Phase Ordering Rationale

- Dependency chain matches PROJECT.md's requested order exactly; research's only addition is to pull two mechanisms (`store_settings` read path, `PaymentProvider` interface + Mock adapter) earlier than their "natural" phase so later phases aren't retrofitting caching/contract design under time pressure.
- Grouping admin CRUD before storefront matches "storefront needs real data to test against," confirmed by both Features and Architecture research.
- Checkout last matches "it's the highest-risk piece and should build on a stable foundation" — also where the bulk of Pitfalls research concentrates, reinforcing that this phase needs the most planning-time scrutiny and possibly a dedicated `/gsd-research-phase` pass on the chosen payment gateway once selected.

### Research Flags

Needs research during planning:
- **Phase 4 (Checkout):** Once a real payment gateway (Mercado Pago/Pagar.me/Asaas) is chosen, its exact webhook payload shape, signature-verification scheme, and installment-fee model need dedicated research/doc-verification — explicitly flagged as MEDIUM/LOW confidence in this pass (not verified against live API docs).
- **Phase 4 (Checkout):** Auth decision (Better Auth vs NextAuth v4 vs hand-rolled JWT) should be resolved explicitly before Phase 2 starts, ideally via a short plan-check/decision step, since it affects the admin route structure.

Standard patterns (skip research-phase):
- **Phase 1 (Schema):** Well-established e-commerce modeling patterns (variant/stock, order-item snapshotting, key-value settings) — HIGH confidence, no novel research needed.
- **Phase 2 (Admin) and Phase 3 (Storefront):** Standard Next.js App Router / RSC / Tailwind patterns, official docs cover caching/revalidation mechanics in depth.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM-HIGH | Core framework choices (Next.js/Prisma/Tailwind/Supabase) HIGH confidence, verified via npm registry and official docs. Payment-gateway and Brazilian shipping-API specifics MEDIUM — market-positioning research, not live API-doc verification; re-verify at implementation time. Auth recommendation (Better Auth) MEDIUM-HIGH, cross-referenced across multiple 2026 sources but is a deviation from PROJECT.md's stated default. |
| Features | MEDIUM-HIGH | Feature landscape pattern-converged across Shopify/VTEX/Nuvemshop/Yampi/Tray — HIGH confidence on what's table-stakes vs differentiator. Specific conversion-lift percentages (e.g., "8-15% sticky-ATC lift") are directional vendor-blog claims, LOW-MEDIUM confidence, treat as directional only. |
| Architecture | HIGH (core patterns) / MEDIUM (payment abstraction specifics) | Next.js caching/revalidation and Prisma data-modeling patterns are HIGH confidence, official-docs-backed. The exact `PaymentProvider` interface shape is a synthesized architectural recommendation (no single canonical Brazilian OSS reference), MEDIUM confidence — validate method signatures once a real gateway is chosen. |
| Pitfalls | MEDIUM-HIGH | Webhook idempotency, stock-race, and connection-pooling patterns verified against multiple independent sources plus official Prisma/Supabase/Next.js docs. Brazilian-gateway-specific chargeback/anti-fraud behavior partly MEDIUM/LOW — general pattern is solid, gateway-specific program requirements need re-verification at integration time. |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Auth framework decision (NextAuth vs Better Auth vs hand-rolled JWT):** Flagged explicitly above — needs an explicit user decision before Phase 2, since PROJECT.md's stated constraint ("NextAuth ou JWT") conflicts with the stack research's 2026 recommendation.
- **Payment gateway selection (Mercado Pago/Pagar.me/Asaas):** Explicitly deferred per PROJECT.md; the `PaymentProvider` abstraction makes this safely deferrable, but exact webhook/tokenization/installment API shapes must be verified against live docs once chosen — not assumed from this research pass.
- **Stock reservation strategy (reserve-on-checkout-start vs decrement-on-payment-confirmed):** Pitfalls research flags a real tradeoff (overselling risk during the Pix payment window vs. blocking inventory on abandoned carts) that needs an explicit decision during Phase 1/4 schema design, not left implicit.
- **Multi-instance cache invalidation on Vercel:** `revalidateTag` behavior across serverless regions/instances should be explicitly tested once the theme editor is built (Phase 2/3), not assumed to "just work" from local testing.

## Sources

### Primary (HIGH confidence)
- npm registry (registry.npmjs.org) — direct version verification (Next.js 16.2.11, Prisma 7.9.0, Zustand 5.0.14, react-hook-form 7.82.0, Tailwind 4.3.3, etc.)
- Prisma ORM 7 upgrade guide and announcement (prisma.io/docs) — driver-adapter requirement, Nov 2025 release
- Next.js official docs — Revalidating, Caching guides (`revalidateTag`, data cache vs full-route cache)
- Supabase official docs — Prisma troubleshooting, connection pooling
- Mercado Pago Developers docs — Pix integration flow, chargeback/anti-fraud pages

### Secondary (MEDIUM confidence)
- Auth.js/Better Auth 2026 migration discussion (GitHub) cross-referenced with LogRocket, makerkit.dev, supastarter.dev comparison articles
- jera-payment wiki (Brazilian multi-gateway adapter precedent)
- Webhook idempotency/deduplication guides (Hooklistener, DEV Community, Excessive Coding)
- Brazilian CEP API comparison and ViaCEP uptime history
- Omniconvert CRO best practices, Brazil payment-landscape guides (PhotonPay, Rebill, Stripe)

### Tertiary (LOW confidence, needs validation)
- Vendor-blog conversion-lift percentages (sticky ATC, announcement bars) — directional only
- Pagar.me/Asaas exact API shapes — not verified against current live docs in this pass; re-verify at gateway-selection time
- Correios API friction claims — single-source blog corroboration, not first-hand API testing

---
*Research completed: 2026-07-24*
*Ready for roadmap: yes*
