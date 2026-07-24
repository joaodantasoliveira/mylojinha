# Architecture Research

**Domain:** Brazilian e-commerce platform (storefront + admin + own checkout)
**Researched:** 2026-07-24
**Confidence:** HIGH (Prisma/Next.js patterns, official docs) / MEDIUM (payment gateway abstraction — inferred from adapter-pattern precedent, no single canonical Brazilian OSS reference)

## Standard Architecture

### System Overview

```
┌───────────────────────────────────────────────────────────────────────┐
│                         Next.js App (single repo)                     │
├───────────────────────────────┬───────────────────────────────────────┤
│         /admin (protected)     │        (storefront) public routes     │
│  ┌───────────┐ ┌────────────┐ │ ┌───────────┐ ┌───────┐ ┌──────────┐ │
│  │ Products  │ │ Settings/  │ │ │ Home/PLP  │ │  PDP  │ │ Cart/    │ │
│  │ Orders    │ │ Theme      │ │ │ (grid,    │ │       │ │ Checkout │ │
│  │ Coupons   │ │ Editor     │ │ │ banners)  │ │       │ │          │ │
│  │ Customers │ │ Banners    │ │ │           │ │       │ │          │ │
│  └─────┬─────┘ └─────┬──────┘ │ └─────┬─────┘ └───┬───┘ └────┬─────┘ │
│        │             │        │       │           │           │       │
├────────┴─────────────┴────────┴───────┴───────────┴───────────┴───────┤
│                    Server Layer (Route Handlers / Server Actions)      │
│  ┌──────────────┐ ┌───────────────┐ ┌─────────────────────────────┐  │
│  │ Auth (NextAuth│ │ store_settings│ │  PaymentProvider interface   │  │
│  │ admin only)   │ │ reader/writer │ │  (mock → real gateway later) │  │
│  └──────────────┘ └───────────────┘ └─────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────┤
│                          Prisma ORM (data access)                     │
├─────────────────────────────────────────────────────────────────────┤
│  Supabase Postgres          │  Supabase/R2 Storage │ Payment Gateway │
│  (products, orders, ...)    │  (images)             │ (webhook in)   │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|-------------------------|
| Admin UI (`/admin/**`) | CRUD for products, categories, orders, customers, coupons, shipping, theme/banners | Server Components for reads + Server Actions for mutations, client components only for interactive editors (image crop, drag-reorder) |
| Storefront UI (public routes) | Product discovery, PDP, cart, checkout UX | Mostly Server Components with ISR; cart/checkout are client-heavy islands |
| Auth layer | Gate `/admin/**`; guest checkout for storefront | NextAuth (Credentials or magic link) with middleware guarding `/admin` |
| `store_settings` service | Single source of truth for theme, banners, layout config | Key-value (or JSON) table read via a cached server function, invalidated via `revalidateTag` on admin save |
| PaymentProvider interface | Decouple checkout from gateway specifics | TypeScript interface + adapter classes (`MockAdapter`, later `MercadoPagoAdapter`, etc.), instantiated via factory from env var |
| Webhook handler | Receive async payment status updates | Route Handler per provider, verifies signature, updates `Order`/`Payment` status, idempotent |
| Order/Checkout service | Orchestrate cart → order → payment → confirmation | Server Actions + a transactional "create order" function in Prisma |
| Image/asset storage | Store product photos, banners | S3-compatible (Cloudflare R2), referenced by URL in DB, uploaded via signed URL from a Route Handler |

## Recommended Project Structure

```
src/
├── app/
│   ├── (storefront)/            # public route group — no auth
│   │   ├── page.tsx              # home (reads store_settings + featured products)
│   │   ├── categoria/[slug]/     # PLP with filters
│   │   ├── produto/[slug]/       # PDP
│   │   ├── carrinho/             # cart page (drawer lives in layout)
│   │   ├── checkout/             # multi-step checkout
│   │   │   ├── identificacao/
│   │   │   ├── entrega/
│   │   │   ├── pagamento/
│   │   │   └── obrigado/[orderId]/   # thank-you + Pix polling
│   │   └── layout.tsx            # injects <style> with CSS vars from store_settings
│   ├── admin/                    # protected route group
│   │   ├── layout.tsx            # auth check (redirect if not session)
│   │   ├── produtos/
│   │   ├── categorias/
│   │   ├── pedidos/
│   │   ├── clientes/
│   │   ├── cupons/
│   │   ├── configuracoes/
│   │   │   ├── tema/             # theme editor (writes store_settings)
│   │   │   ├── banners/
│   │   │   └── frete/
│   │   └── dashboard/
│   └── api/
│       ├── webhooks/[provider]/route.ts   # payment webhook per adapter
│       ├── payment-status/[orderId]/route.ts  # polling endpoint for thank-you page
│       └── upload/route.ts               # signed URL for R2 upload
├── server/
│   ├── db/prisma.ts               # Prisma client singleton
│   ├── settings/
│   │   ├── get-settings.ts        # cached reader (tags: ['store-settings'])
│   │   └── update-settings.ts     # Server Action, calls revalidateTag
│   ├── payments/
│   │   ├── payment-provider.ts    # interface + types
│   │   ├── mock-adapter.ts
│   │   ├── mercadopago-adapter.ts # added later, same interface
│   │   └── provider-factory.ts    # picks adapter from env
│   ├── orders/
│   │   ├── create-order.ts        # transactional cart → order
│   │   └── update-order-status.ts
│   └── auth/
│       └── auth-options.ts        # NextAuth config (admin only)
├── lib/                            # pure helpers (formatting, CEP, cart math)
├── components/
│   ├── admin/                     # admin-only components
│   ├── storefront/                # storefront-only components
│   └── ui/                        # shared primitives (buttons, inputs) — Tailwind based
├── prisma/
│   └── schema.prisma
└── middleware.ts                   # protects /admin/**
```

### Structure Rationale

- **Route groups `(storefront)` vs `admin/`:** keeps URL structure clean (`/produto/x` not `/storefront/produto/x`) while allowing a shared root layout to diverge (admin has no theme injection, no public nav).
- **`server/` (not `lib/`) for anything touching DB/external services:** enforces that Server Components/Actions import from a clearly server-only boundary; pairs well with `import 'server-only'` guard to prevent accidental client bundling of Prisma.
- **`payments/` isolated with a factory:** the checkout code (`create-order.ts`, checkout Server Actions) only ever imports `PaymentProvider` (the interface) and calls `getPaymentProvider()`, never a concrete adapter — this is the mechanism that avoids checkout rewrites later.
- **Components split by audience (`admin/` vs `storefront/`):** admin components can be heavier (rich forms, tables) without bloating the storefront's client JS; storefront components must stay lean for CRO/performance.

## Prisma Schema Shape

This is the recommended data-model shape (conceptual — exact field lists belong in the schema-phase design, not here). Confidence: HIGH — these are well-established e-commerce modeling patterns, not novel.

### Core commerce tables

- **`Product`**: title, slug, description (rich text/HTML or JSON blocks), basePrice, compareAtPrice (for "riscado"), status (`draft`/`active`/`archived`), categoryId(s), createdAt/updatedAt. Does **not** hold stock directly — stock lives per-variant.
- **`ProductVariant`**: productId, size, color (or a generic `options: Json` / `attributes` map if you want more than size/color later), sku (unique), price override (nullable — falls back to product price), stock (int), imageId (optional, "this is the red one" photo). One row per size×color combination actually sold, not a cartesian explosion of unsold combos.
- **`ProductImage`**: productId, variantId (nullable — some images are variant-specific, most are product-level), url, altText, sortOrder, isCover (bool).
- **`Category`**: name, slug, parentId (nullable, self-relation for subcategories), sortOrder. A `Collection`/`Vitrine` model (or a `type` enum on Category: `category` vs `showcase`) covers "Ofertas da semana"-style curated groupings that aren't strictly hierarchical — model as a many-to-many `ProductCollection` join table so a product can appear in multiple showcases without being "in" that showcase as its category.
- **`Order`**: orderNumber (human-friendly, sequential), customerId (nullable — guest checkout stores snapshot fields instead), status enum (`awaiting_payment`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`), subtotal, discountTotal, shippingTotal, total, shippingAddress (embed as JSON or separate `Address` table), trackingCode (nullable), couponId (nullable), createdAt.
- **`OrderItem`**: orderId, productVariantId, productNameSnapshot, priceSnapshot (never trust live product price for historical orders — snapshot at purchase time), quantity, subtotal. Snapshotting matters: if you edit a product's price/name later, past orders must not silently change.
- **`Customer`**: email (unique), name, phone, passwordHash (nullable — guest checkout customers may never set one), createdAt. Guest orders link via email match or a `guestEmail` field on Order without a hard FK.
- **`Coupon`**: code (unique), type (`percent`/`fixed`/`free_shipping`), value, minOrderValue, maxUses, usedCount, startsAt, expiresAt, isActive.
- **`Payment`**: orderId, provider (`mercadopago`/`pagarme`/`asaas`/`mock`), providerPaymentId (external ID — needed to reconcile webhooks), method (`pix`/`credit_card`), status (`pending`/`approved`/`rejected`/`refunded`), rawPayload (Json — store the full gateway response for debugging/audit), amount, createdAt, updatedAt. **Keep `Payment` separate from `Order`**, one-to-many: retries, partial captures, and refunds all need their own rows without mutating order history.
- **`ShippingConfig`** (or `ShippingRule`): region/CEP-range or CEP-prefix, price, estimatedDays, freeShippingThreshold (nullable). Simple flat-rate-by-region model now; leave room for a `provider` field (`flat`/`correios`) so a Correios API integration later is additive, not a rewrite.

### Configuration table

- **`StoreSetting`**: `key` (unique string, e.g. `theme.primaryColor`, `theme.fontFamily`, `banner.home.main`, `layout.home.sections`), `value` (Json — accommodates both scalar strings and structured objects like banner schedule/link/image without needing a new column per setting), `updatedAt`. A flat key-value table (not one row per "theme" object) is the right shape here because: (a) it lets the admin UI save one field at a time without read-modify-write races, (b) new settings can be added without a migration, (c) it maps naturally to a single cached "get all settings as a dict" read.

  Alternative considered: a single `StoreSetting` singleton row with a big `Json` blob for the whole theme. Rejected as primary model because partial updates (just "logo changed") require reading and rewriting the whole blob, increasing risk of clobbering concurrent admin edits — acceptable at 1 admin user, but the key-value shape costs nothing extra and scales better if a second admin user is ever added.

### Data flow notes

- `ProductVariant.stock` is the only stock source of truth. Decrementing it must happen inside the same DB transaction as order creation (see Checkout Data Flow below) to avoid overselling.
- `OrderItem` snapshots price/name; `ProductVariant`/`Product` are the live, editable source. This is the standard pattern to keep historical orders/invoices accurate regardless of later catalog edits.

## Dynamic Theme Flow (store_settings → CSS variables, no redeploy)

**Confidence: HIGH** — based on Next.js official caching/revalidation docs (`revalidateTag`, `next: { tags }`).

### Flow

```
Admin saves theme in /admin/configuracoes/tema
    ↓ (Server Action)
updateStoreSettings({ 'theme.primaryColor': '#ff6600', ... })
    ↓
Prisma upsert into StoreSetting rows
    ↓
revalidateTag('store-settings')   ← invalidates the cached read everywhere
    ↓
Next request to ANY storefront (or admin) page
    ↓
getStoreSettings() re-fetches from DB (cache miss → hits Postgres),
result re-cached under the same tag
    ↓
Root layout renders:
  <html style={{ '--color-primary': settings['theme.primaryColor'], ... }}>
  (or a <style> tag injecting :root { --color-primary: ...; })
    ↓
Tailwind config references var(--color-primary) via arbitrary values
or CSS variable-based color tokens (e.g. `bg-[var(--color-primary)]`
or a Tailwind theme extension mapped to CSS vars)
```

### Implementation pattern

```typescript
// server/settings/get-settings.ts
import 'server-only';
import { prisma } from '@/server/db/prisma';

export async function getStoreSettings() {
  // Wrap in unstable_cache (or React cache()) tagged for on-demand invalidation
  return unstable_cache(
    async () => {
      const rows = await prisma.storeSetting.findMany();
      return Object.fromEntries(rows.map(r => [r.key, r.value]));
    },
    ['store-settings'],
    { tags: ['store-settings'] }
  )();
}
```

```typescript
// server/settings/update-settings.ts
'use server';
import { revalidateTag } from 'next/cache';

export async function updateStoreSettings(entries: Record<string, unknown>) {
  await prisma.$transaction(
    Object.entries(entries).map(([key, value]) =>
      prisma.storeSetting.upsert({ where: { key }, create: { key, value }, update: { value } })
    )
  );
  revalidateTag('store-settings'); // instant, no redeploy, no rebuild
}
```

```tsx
// app/(storefront)/layout.tsx and app/admin/layout.tsx both call getStoreSettings()
export default async function RootLayout({ children }) {
  const settings = await getStoreSettings();
  return (
    <html style={{
      ['--color-primary' as string]: settings['theme.primaryColor'] ?? '#111827',
      ['--color-cta' as string]: settings['theme.ctaColor'] ?? '#f97316',
    }}>
      <body>{children}</body>
    </html>
  );
}
```

### SSR/ISR/caching pitfalls to flag for the roadmap

1. **Don't put a `revalidate = N` (time-based ISR) on pages that read theme settings without also tagging the underlying fetch.** Time-based revalidation alone means a theme change waits up to N seconds; combine with `revalidateTag` for instant admin-triggered updates, and keep a conservative fallback (e.g. `revalidate: 3600`) only as a safety net in case a `revalidateTag` call is missed somewhere.
2. **Full-route cache vs data cache confusion.** Next.js App Router caches at multiple layers: fetch/data cache, full route cache (static HTML), and router cache (client-side). `revalidateTag` invalidates the data cache and, for the segments using that data, triggers a route re-render — but if a page is fully static without dynamic APIs, verify it actually picks up new data after `revalidateTag` in your Next.js version; test this explicitly during the schema/admin build phase, don't assume.
3. **Client-side router cache staleness.** Even after server revalidation, a client that already navigated to a page may show stale content from the client router cache until a hard navigation or `router.refresh()`. For a theme editor, call `router.refresh()` after save so the admin immediately sees the live effect (this is also how you deliver "reflects in real time without deploy" from the requirements).
4. **Avoid storing theme values only in a client-side context/hook fed by a one-time fetch** — that reintroduces the "requires redeploy or full reload" problem the requirement explicitly rejects. The DB must be the source of truth on every server render, not baked into a build-time config file.
5. **Do not hardcode Tailwind color classes (`bg-orange-500`) for theme-driven colors.** Tailwind's static analysis can't pick up dynamic class names built from DB values at build time. Use CSS custom properties set via inline style/`<style>` injection (as above) and reference them with arbitrary-value utilities (`bg-[var(--color-primary)]`) — this is the standard workaround for "Tailwind + runtime-configurable theme."
6. **Middleware and edge runtime**: if `middleware.ts` (used for `/admin` auth) also touches settings, remember middleware runs on the Edge runtime by default, which has different fetch-cache behavior than Node.js server runtime — keep settings-reading logic in Server Components/Route Handlers, not middleware, to avoid subtle caching divergence.

## Admin vs Storefront: Same Repo, Separated by Route Group + Auth Boundary

**Recommendation: single Next.js app/repo, split via route groups, not two separate deployments.**

Rationale:
- Both need the same Prisma client, the same `StoreSetting`/theme system (admin previews changes, storefront renders them), and the same product/order data — splitting into two repos means duplicating types, DB clients, and the settings-read logic, or building an internal API layer purely to avoid code sharing, which is extra complexity with no real benefit at this scale (single store, single admin user, ~200 products).
- Next.js route groups (`(storefront)` vs `admin/`) plus `middleware.ts` protecting `/admin/**` give a clean boundary without repo-splitting overhead.
- Deploying as one Vercel project also means one preview URL per PR, one env-var set, and no cross-origin/cookie complications between admin and storefront auth.
- **When splitting would make sense (not now, flag for later):** if admin traffic patterns or team size demand independent scaling/deploys (e.g., a large ops team hammering the admin with heavy reporting queries that shouldn't affect storefront latency), or if admin needs a completely different auth system/compliance boundary. None of that applies here (explicit: single admin user, small catalog, no multi-tenant).

### Boundary enforcement within the single repo

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Admin routes ↔ Storefront routes | No direct communication — both read/write the same Prisma-backed DB independently | They are peers, not caller/callee; the DB (and `store_settings` cache tag) is the integration point |
| `/admin/**` ↔ Auth | `middleware.ts` checks NextAuth session on every `/admin` request, redirects to login if absent | Keep storefront routes matcher-excluded from this middleware to avoid adding auth overhead to public pages |
| Admin theme editor ↔ Storefront rendering | Admin writes `StoreSetting` rows + calls `revalidateTag('store-settings')`; storefront reads via the same cached function | One-way at write time (admin → DB), symmetric at read time (both admin preview and storefront read identically) |
| Admin order management ↔ Checkout-created orders | Checkout creates `Order`/`OrderItem`/`Payment` rows; admin only reads/updates `status`/`trackingCode` | Admin never creates order line items directly except perhaps manual/offline orders — treat that as a distinct, explicitly-flagged admin action, not the default path |

## Checkout Data Flow

**Confidence: HIGH** for the Next.js/Prisma mechanics; **MEDIUM** for exact Brazilian-gateway webhook contract details (varies per provider — validate against the chosen gateway's docs once selected).

```
1. Cart state (client)
   - Cart persisted in a client store (Zustand/Context) + localStorage or a
     server-side `Cart`/`CartItem` table keyed by a cookie-based cart ID
     (recommended: server-persisted cart survives device/tab loss, needed
     for accurate stock checks before order creation)
        ↓
2. Checkout steps (identificação → entrega → pagamento)
   - CEP lookup (ViaCEP) + shipping calc happen client-side/Server Action,
     do NOT touch payment yet
        ↓
3. "Finalizar pedido" triggers a Server Action: createOrder(cartId, customerInfo, shippingChoice)
   - Inside a single Prisma $transaction:
     a. Re-validate stock for every ProductVariant in the cart (race condition guard)
     b. Decrement ProductVariant.stock
     c. Create Order (status: 'awaiting_payment') + OrderItem rows (price snapshot)
     d. Apply coupon validation/decrement usedCount if present
   - If stock insufficient → abort transaction, return error to checkout UI
        ↓
4. Payment intent creation via PaymentProvider abstraction
   - const provider = getPaymentProvider() // factory reads env, returns adapter
   - const charge = await provider.createPixCharge({ orderId, amount, customer })
     (or provider.createCardCharge(...) for card flow)
   - Create Payment row: { orderId, provider: providerName, providerPaymentId: charge.id,
     status: 'pending', method, rawPayload: charge.raw }
        ↓
5. Customer redirected to /checkout/obrigado/[orderId]
   - Page renders Pix QR/copia-e-cola (for Pix) from the charge response,
     or a "processing" state for card
        ↓
6. Payment gateway sends async webhook → POST /api/webhooks/[provider]
   - Verify signature/secret per provider's spec
   - Look up Payment by providerPaymentId
   - Idempotency check: if already 'approved', return 200 without reprocessing
   - Update Payment.status + Order.status ('paid') in a transaction
        ↓
7. Thank-you page reflects confirmation
   - Recommended: polling (GET /api/payment-status/[orderId] every 3-5s,
     stop on terminal status) — simplest, no persistent-connection infra
     needed, acceptable UX for Pix confirmation windows (seconds to ~1 min)
   - Alternative (defer unless proven necessary): Supabase Realtime
     subscription on the Order/Payment table for push-based updates —
     more complex infra for marginal UX gain at this order volume;
     flag as a "nice-to-have later," not part of MVP checkout
```

### Why re-validate stock inside the order transaction, not just at cart display time

Two customers can view the last unit of a variant simultaneously. Stock must be decremented atomically as part of order creation (`SELECT ... FOR UPDATE`-equivalent via Prisma transaction + conditional update, e.g. `updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })` and checking the resulting count) — never trust a stock check that happened earlier in the request lifecycle (cart page load) as still valid at order-creation time.

### Why polling over WebSocket for the thank-you page

- Pix confirmation typically resolves within seconds to low minutes; a page that polls every 3-5s for a bounded window (e.g., stop after 5 minutes, show "ainda processando, avisaremos por e-mail") gives near-real-time UX without running a WebSocket server or paying for a managed realtime service.
- Supabase does offer Realtime (Postgres change streams) which is a legitimate option later if polling proves insufficient, but it adds a client subscription lifecycle, connection management, and an extra failure mode (subscription drops silently) — not justified for a single-store MVP with the traffic profile described (small catalog, paid-traffic funnel, not massive concurrent checkout volume).

## PaymentProvider Abstraction Design

**Confidence: MEDIUM** — the interface-segregation/adapter pattern itself is HIGH confidence (standard, seen across `jera-payment` and similar Brazilian multi-gateway libraries per search), but exact method signatures should be validated against whichever gateway is eventually chosen; Mercado Pago, Pagar.me, and Asaas differ meaningfully in Pix charge creation and webhook payload shape.

### Interface

```typescript
// server/payments/payment-provider.ts
export interface PaymentProvider {
  createPixCharge(input: CreatePixChargeInput): Promise<PixCharge>;
  createCardCharge(input: CreateCardChargeInput): Promise<CardCharge>;
  getPaymentStatus(providerPaymentId: string): Promise<PaymentStatus>;
  // Webhook parsing is provider-specific (different payload shapes/signature
  // schemes) — do NOT try to force one generic handleWebhook(req) across
  // providers; instead give each adapter a parse+verify method the shared
  // route handler calls, and let the *route* be provider-specific
  // (/api/webhooks/mercadopago, /api/webhooks/pagarme, etc.)
  verifyAndParseWebhook(rawBody: string, headers: Headers): WebhookEvent;
}

export interface CreatePixChargeInput {
  orderId: string;
  amountCents: number;
  customerName: string;
  customerDocument?: string; // CPF — Mercado Pago/Asaas require this for Pix
  expiresInMinutes?: number;
}

export interface PixCharge {
  providerPaymentId: string;
  qrCodeImageUrl: string;
  qrCodeCopyPaste: string; // "copia e cola" string
  expiresAt: Date;
  raw: unknown; // full provider payload, stored for audit/debugging
}

export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded';

export interface WebhookEvent {
  providerPaymentId: string;
  status: PaymentStatus;
  raw: unknown;
}
```

### Factory (swap point)

```typescript
// server/payments/provider-factory.ts
import 'server-only';

export function getPaymentProvider(): PaymentProvider {
  const provider = process.env.PAYMENT_PROVIDER ?? 'mock';
  switch (provider) {
    case 'mercadopago': return new MercadoPagoAdapter();
    case 'pagarme': return new PagarmeAdapter();
    case 'asaas': return new AsaasAdapter();
    default: return new MockAdapter();
  }
}
```

### Why this avoids checkout rewrites when swapping gateways

1. **Checkout Server Actions and pages only ever import `PaymentProvider` (interface) and `getPaymentProvider()` (factory) — never a concrete adapter class.** The thank-you page renders `charge.qrCodeImageUrl` / `charge.qrCodeCopyPaste`, which is a shape every adapter must produce, regardless of how each gateway names its fields internally.
2. **CPF/document collection, Pix expiry display, and amount-in-cents handling are normalized in the input/output types**, not left to each call site to know gateway quirks (e.g., Mercado Pago wants amount as decimal reais, Pagar.me/Asaas may want cents — that conversion belongs *inside* the adapter, never in checkout code).
3. **Webhooks are the one place true genericization is risky** — Mercado Pago, Pagar.me, and Asaas each have distinct webhook payload shapes and signature-verification schemes. The pragmatic pattern (seen in the `jera-payment`-style Brazilian multi-gateway libraries) is: one route per provider (`/api/webhooks/[provider]/route.ts` dispatching by the `provider` path segment to the matching adapter's `verifyAndParseWebhook`), which then produces the same normalized `WebhookEvent` shape consumed by one shared `handleWebhookEvent(event)` function that updates `Payment`/`Order`. This keeps provider-specific parsing isolated to the adapter while the business logic (update order status) stays gateway-agnostic.
4. **The Mock adapter must be a first-class citizen, not a throwaway stub** — build it to simulate both the Pix "pending → approved after N seconds" flow (e.g., a `setTimeout`-driven local webhook call, or a dev-only endpoint to manually flip status) and card approval/decline paths, so checkout, order-status updates, and the thank-you polling UI can all be built and tested end-to-end *before* a real gateway is chosen (matches the explicit out-of-scope decision to defer gateway selection).
5. **Store `rawPayload` on every `Payment` row.** When you do plug in a real gateway, discrepancies between documented and actual webhook payloads are common in practice; having the raw payload persisted from day one (even for mock) makes debugging the eventual real-gateway integration much faster and avoids a schema change at that point.

### Known Brazilian gateway differences to anticipate (validate at integration time, not now)

- **Mercado Pago**: mature SDKs, Pix + card + boleto, webhook uses a topic/id query-param model requiring a follow-up GET to fetch full payment details (webhook payload itself is often just a notification, not the full object).
- **Pagar.me**: has historically shifted API versions (v4/v5); check current version docs when integrating — do not assume training-data familiarity with its API shape is current.
- **Asaas**: strong for boleto/Pix, webhook payload includes the object directly (less of a "fetch full details" round trip than Mercado Pago in some flows) — but this must be re-verified against current docs at integration time, not assumed from this research pass.

These differences are exactly why the adapter boundary must live *inside* `server/payments/*-adapter.ts` files and never leak into checkout Server Actions or UI components.

## Suggested Build Order / Dependency Order

The user has already specified the macro order (schema → admin → storefront → checkout). This section adds the *why* and the finer-grained dependencies within and across those phases, for the roadmap to structure into concrete phases.

1. **Prisma schema + migrations (foundation for everything else)**
   - Must exist before any CRUD UI, because both admin and storefront read/write through it.
   - Include `StoreSetting` in this phase even though the theme *editor* UI comes later — the storefront layout needs to read it from day one (even with hardcoded fallback defaults) so later phases aren't retrofitting the CSS-variable mechanism.
   - Seed script (a handful of categories/products/settings) should be built here — every later phase needs realistic data to develop against.

2. **Admin panel** (depends on: schema, auth)
   - Auth (NextAuth + middleware protecting `/admin`) must land before or alongside the first admin CRUD screen — don't build unprotected admin pages "temporarily," it creates a security debt that's easy to forget.
   - Build order within admin: **Products/Variants → Categories/Collections → Theme/Banners editor → Shipping config → Coupons → Orders (read-only view first, since no orders exist yet) → Customers.**
     - Products before categories-as-filter, because categories need at least a few products to be testable, but categories themselves are simpler and can be scaffolded first structurally.
     - Theme/banner editor depends on the `store_settings` read mechanism from Phase 1 already existing — this is the phase that builds the *write* side (admin form → Server Action → `revalidateTag`) on top of the *read* side built in Phase 1.
     - Orders/Customers management in the admin phase will initially have no real data (no checkout yet) — build the list/detail views now, but full lifecycle testing (status transitions triggered by real payment events) only becomes possible once checkout (phase 4) exists. Flag this explicitly in the roadmap: admin order management is "built" in phase 2 but only "fully validated" after phase 4.

3. **Storefront** (depends on: schema, `store_settings` read + theme CSS-var mechanism, admin-produced data to render)
   - Needs real products/categories/settings to exist (from admin, or from the seed script) to be meaningfully built/tested.
   - Build order: **Home (theme + banners + featured products) → PLP/category pages with filters → PDP → Cart (drawer + page).** Cart can be built with client-only state initially; whether it needs server persistence becomes relevant once checkout (needing stock re-validation) is designed.
   - Checkout is explicitly deferred to phase 4 per the user's requested order, but the **cart→checkout handoff contract** (what shape of cart data checkout will consume) should be decided during this phase to avoid rework, even though checkout itself isn't built yet.

4. **Checkout** (depends on: schema — Order/OrderItem/Payment/Coupon models; storefront — cart; admin — order status must be visible/manageable; PaymentProvider abstraction)
   - Build order within checkout: **PaymentProvider interface + Mock adapter → Order creation flow (identificação → entrega → pagamento steps, stock-safe transaction) → Webhook route (mock-adapter-driven) → Thank-you page with polling → Coupon application in cart/checkout.**
   - The PaymentProvider interface and Mock adapter should be built *first* within this phase, before the multi-step checkout UI, so the UI is built against a stable contract rather than co-evolving with gateway-specific code that doesn't exist yet.
   - This phase is the natural point to close the loop back to admin: once real orders flow in, re-verify admin's order list/detail/status-update screens against real data shapes.

### Cross-cutting dependency notes for the roadmap

- **`store_settings` read mechanism is a phase-1 (schema) deliverable, not a phase-2 (admin) or standalone deliverable** — both admin and storefront layouts need it from their first render. Building it once in phase 1 (even with a placeholder admin write path, or none yet) avoids two teams/passes reinventing the caching approach.
- **Auth (`/admin` protection)** should land at the very start of phase 2, not be retrofitted after several admin screens exist.
- **Image upload (R2/S3-compatible)** is needed by both product photos (phase 2) and banner images (phase 2) — build the signed-upload Route Handler once, reuse for both, don't duplicate per-feature.
- **The PaymentProvider Mock adapter is valuable earlier than checkout implies** — consider standing up the interface + mock in parallel with late admin work (e.g., while building the orders list screen) so checkout phase starts with a stable contract already in place, rather than designing the interface under checkout-phase time pressure.

## Anti-Patterns

### Anti-Pattern 1: Reading `store_settings` ad-hoc per component instead of one cached accessor

**What people do:** Sprinkle `prisma.storeSetting.findMany()` (or per-key `findUnique`) calls across many Server Components/pages that need theme/banner data.
**Why it's wrong:** Multiplies DB round-trips per request, makes the tag-based invalidation story inconsistent (some reads cached, some not), and makes it easy to forget a cache tag on a new call site, causing stale theme values in some parts of the site after an admin edit.
**Instead:** One `getStoreSettings()` function (tagged, cached) that every consumer calls; treat it like a config singleton for the request.

### Anti-Pattern 2: Letting checkout code branch on gateway name

**What people do:** `if (provider === 'mercadopago') { ... } else if (provider === 'pagarme') { ... }` directly inside checkout Server Actions or the thank-you page.
**Why it's wrong:** Exactly the rewrite risk the requirements explicitly call out avoiding — every future gateway swap or addition requires touching checkout/UI code again.
**Instead:** All gateway-specific branching lives inside `server/payments/*-adapter.ts` files; checkout code only calls the `PaymentProvider` interface methods.

### Anti-Pattern 3: Trusting client-side or cart-load-time stock checks at order-creation time

**What people do:** Check `variant.stock > 0` when rendering the PDP/cart, and treat that as sufficient before creating the order.
**Why it's wrong:** Under paid-traffic spikes (explicitly the traffic profile here), concurrent purchases of the last unit cause overselling.
**Instead:** Re-check and atomically decrement stock inside the same DB transaction that creates the `Order`/`OrderItem` rows, using a conditional update that fails if stock is insufficient.

### Anti-Pattern 4: Splitting admin and storefront into separate Next.js apps prematurely

**What people do:** Create `admin-app/` and `storefront-app/` as separate deployables "for security isolation" from the start.
**Why it's wrong:** At this scale (single store, single admin user, shared data model and shared theme system), the split multiplies infra/config work and creates a temptation to duplicate types/DB access instead of sharing them, without a corresponding real benefit.
**Instead:** Single repo, route groups + middleware-based auth boundary; revisit only if concrete scaling/compliance/team-size reasons emerge later.

### Anti-Pattern 5: Modeling `store_settings` as a single giant JSON blob row

**What people do:** One `Settings` table with one row and a `data: Json` column holding the entire theme/banner/layout config.
**Why it's wrong:** Every save (e.g., changing one color) requires reading and rewriting the entire blob, increasing the chance of losing concurrent partial edits and making it harder to reason about "what changed" or add new fields incrementally.
**Instead:** Key-value rows (`key`, `value: Json`) — partial updates are natural upserts, no read-modify-write of unrelated fields, and adding a new setting is just a new row, not a migration.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|---------------------------|
| Single store, ~200 products, 1 admin (current target) | Everything above as designed: single repo, key-value settings, polling for payment status, flat-rate shipping. No changes needed. |
| Growth to several thousand products / heavier admin usage | Add pagination/virtualization to admin product lists; consider read-replica or connection pooling tuning for Supabase (Prisma + serverless connection limits become relevant on Vercel — use Prisma's connection pooling/Data Proxy or Supabase's pgbouncer mode); this is a real, known Prisma-on-serverless gotcha to flag for the roadmap's checkout/admin phases. |
| High concurrent checkout volume (successful paid-traffic campaign) | Stock-decrement contention on hot variants may need row-level locking tuning or a queue-based reservation system; polling-based payment status may need to move to Supabase Realtime or a push mechanism if polling load becomes significant; this is explicitly a "later" concern, not MVP. |

### Scaling Priorities

1. **First likely bottleneck: Prisma connection exhaustion on serverless (Vercel + Supabase).** Vercel's serverless functions can each open a DB connection; without pooling this exhausts Postgres connection limits under moderate concurrent traffic. Fix: use Supabase's connection pooler (pgbouncer, transaction mode) for the Prisma `DATASOURCE_URL` in production, keep a direct URL only for migrations. Flag this for the schema-phase setup, not as an afterthought.
2. **Second: full-route cache / revalidation correctness bugs on the theme system**, since it's the one place where caching mistakes are user-visible (wrong colors/banners showing) rather than just a performance concern — worth explicit manual testing after building the theme editor, not just trusting the mechanism.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|----------------------|-------|
| Supabase Postgres | Prisma Client over a pooled connection string | Use pgbouncer/transaction-mode URL for app runtime, direct URL for `prisma migrate` |
| Cloudflare R2 (or other S3-compatible storage) | Signed upload URLs generated server-side, client uploads directly to storage, URL saved to DB | Avoids routing large image bytes through the Next.js server function itself |
| ViaCEP | Simple public REST GET by CEP, called from a Server Action or client fetch during the "entrega" checkout step | No auth needed; has occasional downtime — always handle failure gracefully (allow manual address entry fallback) |
| Payment gateway (Mercado Pago/Pagar.me/Asaas, TBD) | Adapter-per-provider behind `PaymentProvider` interface; webhook route per provider | Signature verification scheme differs per provider — implement inside each adapter, never shared generically |
| NextAuth | Session-based auth restricted to `/admin/**` via middleware | Guest checkout on storefront explicitly does not use this auth system |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|----------------|-------|
| Admin ↔ Storefront | Shared DB + shared `store_settings` cache tag; no direct API calls between them | They're peers within one app, not client/server of each other |
| Checkout Server Actions ↔ PaymentProvider | Interface calls only (`createPixCharge`, etc.) | Never branch on provider name outside `server/payments/*` |
| Webhook route ↔ Order/Payment update logic | Route parses+verifies (provider-specific) → calls one shared `handleWebhookEvent(normalizedEvent)` | Keeps business logic (order status transition) provider-agnostic even though parsing isn't |
| Cart (client state) ↔ Order creation (server) | Cart contents sent to a Server Action at "finalizar pedido," server re-validates everything (price, stock) rather than trusting client-submitted totals | Never trust client-computed totals for the actual charge amount — recompute server-side from current DB prices/stock |

## Sources

- [Next.js — Getting Started: Revalidating](https://nextjs.org/docs/app/getting-started/revalidating) — HIGH confidence, official docs, `revalidateTag`/`revalidatePath` mechanics
- [Next.js — Guides: Caching](https://nextjs.org/docs/app/guides/caching-without-cache-components) — HIGH confidence, official docs, data cache vs full-route cache layers
- [Mercado Pago Developers — Pix payment integration docs](https://www.mercadopago.com.br/developers/en/docs/checkout-api-orders/payment-integration/pix) — MEDIUM confidence, official but verify current API version at integration time
- [jera-payment wiki — multi-gateway abstraction (Iugu/Mercado Pago/Pagar.me)](https://github.com/jera/jera-payment/wiki) — MEDIUM confidence, community pattern precedent for Brazilian multi-gateway adapters, not officially maintained reference
- [dev.to — Gateways de pagamento no Node.js genérico (Woovi, Stripe, Pagar.me)](https://dev.to/devdoido/gateways-de-pagamento-no-nodejs-de-forma-generica-woovi-stripe-e-pagarme-12k8) — LOW/MEDIUM confidence, community article illustrating generic adapter pattern for Brazilian + international gateways
- General Prisma/e-commerce data-modeling conventions (variant-level stock, order-item price snapshotting, separate Payment table from Order) — MEDIUM confidence, established industry pattern from training data, not tied to a single authoritative source; consistent with how most e-commerce schemas (Shopify's own data model, Medusa.js, Saleor) separate these concerns

---
*Architecture research for: Brazilian e-commerce platform (storefront + admin + own checkout), Next.js/Prisma/Supabase*
*Researched: 2026-07-24*
