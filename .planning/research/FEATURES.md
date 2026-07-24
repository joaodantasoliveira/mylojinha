# Feature Research

**Domain:** Brazilian D2C e-commerce (storefront + admin + own checkout), single-owner, small catalog (~200 SKUs), paid-traffic acquisition (Meta/Google/TikTok Ads)
**Researched:** 2026-07-24
**Confidence:** MEDIUM-HIGH (feature landscape is well-established/stable across Shopify, VTEX, Nuvemshop, Yampi, Tray — pattern convergence gives HIGH confidence; specific conversion-lift numbers are directional industry benchmarks, MEDIUM confidence)

## Feature Landscape

### Table Stakes (Users Expect These)

Missing these makes the store feel broken, untrustworthy, or unable to complete a paid-traffic funnel.

#### Admin / Back-office

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Authenticated admin panel (`/admin`) | Any back-office needs access control | LOW | Single-owner = single role is fine for v1; NextAuth/JWT session, no complex RBAC needed |
| Dashboard with core metrics (sales today/month, AOV, top products, pending orders) | Owner needs a daily "is the store OK" glance; feeds ad-spend decisions | LOW-MEDIUM | Pure read aggregation queries over orders table; no BI tool needed at this scale |
| Product CRUD (title, rich description, price, sale price, SKU, category, status draft/active/out-of-stock) | Baseline requirement to run any store | MEDIUM | Rich text needs a simple WYSIWYG (Tiptap/Lexical), not a CMS |
| Variants (size/color) with per-variant stock | Physical goods (apparel, accessories) almost always need this; even generic catalogs benefit | MEDIUM-HIGH | Data-model decision made early: product → variants → stock, not bolted on later (see Dependencies) |
| Multi-image upload with reordering + cover image | PDP without multiple angles kills trust/conversion | MEDIUM | S3/R2 direct upload + signed URLs; reordering is drag-and-drop UI, cheap once storage works |
| Low-stock alert | Prevents overselling with paid traffic driving spikes | LOW | Simple threshold check, can be a dashboard badge, not a notification system in v1 |
| Categories/subcategories + curated collections ("vitrines", e.g. "Ofertas da semana") | Even 200 SKUs need browsing structure; curated collections drive campaign landing pages | LOW-MEDIUM | Many-to-many product-collection relation; collections double as ad-landing-page targets |
| Theme editor (primary/secondary/CTA color, font, logo, favicon) stored in DB | Explicit requirement — single owner rebranding without a developer | MEDIUM | `store_settings` table, consumed via CSS variables/Tailwind theme tokens at request time or ISR revalidation |
| Banner editor (home/category, image + text + link + start/end scheduling) | Standard for any campaign-driven store; lets owner run promos without deploys | MEDIUM | Scheduling logic is simple date-range filter; store banners as rows, not JSON blobs, to allow ordering/scheduling queries |
| Home layout editor (sections: grid, carousel, featured, social proof) | Owner needs to compose the home page for different campaigns without code | MEDIUM-HIGH | Section-based config model (ordered list of typed blocks in DB) — the single highest-leverage architecture decision, see Architecture research |
| Order management (status pipeline: awaiting payment → paid → picking → shipped → delivered → cancelled) + manual status/tracking code update | Core operational loop; owner fulfills orders manually at this scale | LOW-MEDIUM | State machine is small and linear; no need for complex workflow engine |
| Customer management with order history | Owner needs to look up "who bought what" for support | LOW | Mostly a read view joining orders by customer; guest checkout means "customer" record may just be email+phone, no forced accounts |
| Coupons/promotions (%, fixed value, free shipping; validity window, min order value, usage limit) | Standard growth lever for paid traffic (works with ad discount codes) | MEDIUM | Needs to be applied consistently in cart AND checkout AND order total recalculation server-side (never trust client total) |
| Shipping configuration (fixed by region/CEP range initially) | Cannot check out without a shipping cost; Correios/carrier API is a later evolution | LOW-MEDIUM | Table of CEP-prefix → price/deadline is enough for v1; abstract behind a `ShippingProvider`-like interface so real carrier API can plug in later |
| Pixel/tracking config from panel (Meta Pixel ID, GA4 Measurement ID, TikTok Pixel ID + standard events) | Paid traffic is the entire acquisition strategy — pixels are non-negotiable, and owner must be able to change IDs without a deploy | LOW-MEDIUM | Store IDs in `store_settings`; inject via server-rendered `<script>` tags; fire standard events (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase) via a small analytics abstraction so all three vendors receive events from one call site |

#### Storefront

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Home page: hero/banner, product grid with category/price/size filters, sorting | Standard entry point; paid traffic often lands here for broad campaigns | MEDIUM | Filters can be simple query-param driven server components at 200 SKUs — no search engine (Algolia/Meilisearch) needed yet |
| PDP: gallery with zoom, strikethrough original price + sale price, variant selector, stock indicator, social proof, related products, "Buy now" + "Add to cart" | This is where paid-traffic landing pages point; every missing element directly taxes conversion | MEDIUM-HIGH | "Buy now" (skip cart, go straight to checkout) is a proven conversion lever for single-product ad campaigns |
| Cart: drawer (slide-out) + full page, quantity update, remove item, apply coupon, subtotal | Users expect to review/edit before checkout; drawer avoids full navigation away from PDP | MEDIUM | Drawer and full page should share the same cart state/logic (client cart store + server sync) |
| Checkout: guest checkout, address via CEP autofill (ViaCEP), Pix (QR + copia-e-cola) and card (installments), order confirmation, thank-you page with live payment status | This is the money path; every added field or forced signup increases abandonment | HIGH | Multi-step but must minimize fields; guest checkout is mandatory in Brazil (forced account creation is a top abandonment cause) |
| CEP-based address autofill | Universally expected in Brazilian checkouts; typing full address manually feels broken/outdated | LOW | ViaCEP is free, no auth, well-documented — trivial integration, huge perceived-quality win |
| Pix payment (QR code + copia-e-cola) | Pix is ~40%+ of Brazilian e-commerce payment volume and effectively expected by consumers | MEDIUM-HIGH (behind `PaymentProvider` abstraction) | Must show pending→paid state transition live (polling or webhook-driven) since Pix confirmation is asynchronous (seconds, not instant) |
| Card payment with installments ("parcelamento") | Brazilian consumers strongly expect installment options on cards; absence reduces average ticket size on higher-price items | MEDIUM-HIGH | Installment count/interest rules usually come from the gateway; abstract via `PaymentProvider.createCardCharge` |
| Order confirmation / thank-you page with live status | Post-purchase reassurance; also the natural home for the `Purchase` pixel event fire and upsell | LOW-MEDIUM | Poll payment status or listen for webhook-driven update; this is also where conversion tracking must fire exactly once (dedupe via order ID) |
| Mobile-first responsive layout | Majority of paid social traffic (Meta/TikTok) is mobile; a poor mobile checkout kills ROAS | MEDIUM | Design mobile-first from day one, not adapted later — retrofitting is expensive |
| Fast page loads (optimized images: WebP/AVIF, lazy loading, minimal JS on PDP/checkout) | Paid traffic = you pay per click; slow pages directly burn ad budget via bounce | MEDIUM | Next.js Image component + R2/S3 CDN covers most of this "for free" if used correctly |

### Differentiators (Competitive Advantage)

Not required for a functioning store, but these are where a small paid-traffic-driven store meaningfully outperforms a generic template.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Sticky mobile add-to-cart / buy-now bar on PDP (price + CTA always visible while scrolling) | Recovers users who scroll past the primary CTA reading reviews/description; commonly cited 8-15% lift on mobile | LOW-MEDIUM | Pure frontend component, no backend dependency — high ROI, prioritize early |
| Free-shipping progress bar in cart/drawer ("Faltam R$X para frete grátis") | Anchors AOV upward by giving a visible, achievable target during the exact moment of cart review | LOW-MEDIUM | Requires shipping-threshold config in `store_settings` + live cart subtotal comparison — cheap once cart + shipping config exist |
| Real social proof (verified review count/stars, "N pessoas compraram nas últimas 24h", recent-purchase toast) | Brazilian paid-traffic funnels (Meta/TikTok ads → landing PDP) convert heavily on trust signals since the buyer has no prior brand relationship | MEDIUM | Start with a simple reviews table + moderation flag in admin; avoid fabricated "fake urgency" (see Anti-Features/legal risk) |
| One-click "Buy Now" flow (skip cart, jump straight to checkout step 1 pre-filled) | Ad campaigns for a single hero product benefit from removing an entire funnel step | MEDIUM | Depends on cart + checkout both existing; mostly a routing/UX shortcut, not new backend logic |
| Post-purchase/order-bump upsell (simple "add this too" on thank-you or in checkout) | Increases AOV without new acquisition spend | MEDIUM-HIGH | Defer to v1.x — needs checkout to be rock-solid first; adding mid-checkout upsells too early risks breaking the core flow |
| Coupon auto-apply from URL/UTM (ad-specific discount codes) | Lets each ad creative/campaign carry its own offer, closing the loop between ad promise and checkout price | LOW-MEDIUM | Depends on coupon engine existing; just reads a query param and pre-applies |
| Abandoned cart recovery (email/WhatsApp nudge) | Recovers a meaningful % of paid-traffic clicks that don't convert same-session | MEDIUM-HIGH | Needs guest email capture early in checkout + a scheduled job/webhook; strong v1.x candidate, not v1 |
| A/B-testable home sections (toggle which layout block is live) | Because paid traffic is the main channel, being able to test hero/banner variants without a deploy compounds CRO gains over time | MEDIUM | Falls out naturally from the section-based home-layout data model already planned for the theme editor — cheap to add a "variant" flag once that model exists |
| Live inventory/urgency indicators ("só restam 3 unidades") sourced from real stock | Converts stock data already in the system into a trust-preserving urgency signal (as opposed to fake countdown timers) | LOW | Purely a read of existing variant stock — no new data needed, just UI |
| WhatsApp click-to-chat button (PDP/checkout abandonment recovery) | Extremely common and effective trust/support channel in Brazilian D2C commerce | LOW | Static link/component; no integration complexity |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|------------------|-------------|
| Full custom page builder / drag-and-drop CMS (Webflow-style) for every page | "Owner should be able to change anything visually" | Massively increases build complexity and QA surface for a single-owner, 200-SKU store; most of this is served by the theme + banner + home-section editor already scoped | Ship the constrained section-based home/theme/banner editor (fixed block types with configurable content) — 80% of the flexibility at 20% of the cost |
| Multi-gateway payment marketplace / dynamic gateway switching per order | "Flexibility to switch providers anytime" | Adds abstraction overhead and testing burden before even one gateway is chosen; premature given gateway choice is explicitly still pending | `PaymentProvider` interface with one mock adapter now, one real adapter later (already decided in PROJECT.md) — correct scope |
| Real-time carrier shipping API integration (Correios/Melhor Envio rate shopping) at v1 | "Accurate live shipping cost" | Adds external API dependency, auth, rate-limit handling, and failure-mode complexity before there's even order volume to justify it | Fixed rate table by CEP-range/region in v1; abstract behind an interface so a real carrier integration can be swapped in later without touching checkout |
| Full RBAC / multi-user admin roles & permissions | "Might need a team later" | Single owner today — building role management, invitations, and permission checks is pure speculative complexity | Single authenticated admin account; revisit only if a second operator is actually hired |
| Native mobile app | "Feels more premium" | Explicitly out of scope in PROJECT.md; doubles the surface area (app store review, push infra, native code) for a paid-traffic funnel that already works fine as a fast mobile web experience | Mobile-first responsive web + PWA-lite touches (fast load, add-to-homescreen) if desired later |
| Marketplace / multi-vendor support | Speculative future pivot | Fundamentally different data model (vendor payouts, split shipping, vendor onboarding) — building it in now would distort schema and admin UX for a single-owner store | Explicitly out of scope; revisit only as a separate future product decision |
| Full internationalization (multi-language/multi-currency) | "Future-proofing" | Brazil-specific concerns (CEP, CPF/CNPJ, Pix, Correios, BRL formatting) are baked into checkout/shipping logic; abstracting for i18n now adds friction with no near-term buyer | Hardcode pt-BR/BRL/CEP assumptions; revisit only if genuinely expanding beyond Brazil |
| Fake urgency / fabricated countdown timers and fake "X people viewing this" counters | Looks like a quick CRO win copied from aggressive dropshipping templates | Legally risky under Brazilian consumer protection law (CDC) as misleading advertising; also damages trust and repeat-purchase rate once discovered | Use only real signals: actual stock counts, actual recent-order counts, genuine review counts |
| Complex loyalty/points program | "Increase repeat purchases" | Needs meaningful repeat-customer volume to pay off; premature for a pre-launch single-owner store with unproven product-market fit | Defer to v2+; focus v1 on nailing first-purchase conversion |
| Full analytics/BI dashboard (cohort analysis, funnels, LTV modeling) in-admin | "Data-driven owner wants deep insights" | Duplicates what GA4/Meta Ads Manager/TikTok Ads Manager already provide for free; building this in-house is a large, low-leverage effort | Ship the pixel/tracking config so GA4/Meta/TikTok get clean data, and keep in-admin dashboard to simple operational metrics (sales, AOV, top products, pending orders) |

## Feature Dependencies

```
Product CRUD (with variants + stock)
    └──requires──> Prisma schema: Product, Variant, Stock (phase 1, per PROJECT.md build order)

Categories/Collections
    └──requires──> Product CRUD (needs products to categorize)

Home Layout Editor (section-based)
    └──requires──> Theme editor data model (store_settings pattern)
    └──enables──> Banner editor (banners are one section type)
    └──enables──> A/B-testable home sections (differentiator, reuses same model)

Cart (drawer + full page)
    └──requires──> Product CRUD + Variant stock (needs sellable items with live stock)
    └──requires──> Coupon engine (to "apply cupom" in cart)

Checkout
    └──requires──> Cart (checkout starts from cart contents)
    └──requires──> Shipping config (CEP → price/deadline lookup for delivery step)
    └──requires──> PaymentProvider abstraction (Pix + card charge creation)
    └──requires──> Order management (checkout creates an Order record; admin manages it after)

Pix/Card payment
    └──requires──> PaymentProvider interface + mock adapter (already decided; real gateway later)
    └──enables──> Payment webhook → Order status auto-update
    └──enables──> Thank-you page live status (polls/receives the same status transition)

Pixel/Tracking config (Meta/GA4/TikTok)
    └──requires──> store_settings table (IDs stored in DB, not hardcoded)
    └──enhances──> Checkout + Thank-you page (fires InitiateCheckout/Purchase events)

Coupon/Promotions engine
    └──enhances──> Cart (apply cupom)
    └──enhances──> Checkout (recalculate total server-side)
    └──enables──> Coupon auto-apply from URL/UTM (differentiator)

Free-shipping progress bar (differentiator)
    └──requires──> Shipping config (threshold value)
    └──requires──> Cart (live subtotal to compare against threshold)

Sticky add-to-cart bar (differentiator)
    └──requires──> PDP (variant selector, price display)

Abandoned cart recovery (differentiator, v1.x)
    └──requires──> Guest email capture in checkout (must happen before payment step)
    └──requires──> Order/Cart persistence with customer contact info

RBAC / multi-user admin ──conflicts-with-current-scope──> Single-owner authenticated admin (v1 decision)
Marketplace / multi-vendor ──conflicts-with-current-scope──> Single-store schema (v1 decision)
```

### Dependency Notes

- **Variants + stock must be in the initial Prisma schema, not bolted on later:** retrofitting variant-level stock onto a product-only schema forces migrating every order line item and cart item reference — this is the single highest-cost schema mistake to avoid, matching the user's explicit "schema should support growth without major rework" constraint.
- **Home Layout Editor and Theme Editor should share one underlying model:** both are "configurable presentation stored in DB." Building banners as a special-cased table separate from a generic "home sections" model creates duplicate admin UI and duplicate rendering logic later. Model banners as one section *type* within the section-based home layout.
- **Checkout cannot be built before Cart, Shipping config, and PaymentProvider exist** — this matches the PROJECT.md build order (schema → admin → storefront → checkout) and should not be compressed; checkout is the highest-complexity, highest-risk piece and benefits from everything else being stable first.
- **Payment webhook and Thank-you live status share the same state-transition logic** — design the Order status state machine once, and have both the webhook handler and the polling/status endpoint read from it, to avoid divergent status logic.
- **Pixel/tracking config depends only on `store_settings`**, not on any other commerce feature — it can technically be implemented early and should be, since standard events (ViewContent, AddToCart, InitiateCheckout, Purchase) need to be wired into PDP, cart, and checkout as those are built, not retrofitted afterward (retrofitting event firing is error-prone and risks double-counting or missing events).
- **Coupon engine must be enforced server-side at checkout total calculation**, not just in the cart display — a cart-only discount that isn't re-validated at order creation is a common security/business-logic bug (client-trusted totals).

## MVP Definition

### Launch With (v1)

Minimum viable product to run real paid traffic and take real orders.

- [ ] Authenticated single-owner admin — required to operate the store at all
- [ ] Product CRUD with variants + stock + images — nothing to sell without this
- [ ] Categories/collections — minimum browsing structure even at 200 SKUs
- [ ] Theme editor + banner editor + section-based home layout — explicit "no-code rebrand" requirement from PROJECT.md
- [ ] Order management (status pipeline + manual tracking code) — required to fulfill any order
- [ ] Customer management (basic, from guest-checkout data) — required for support/lookups
- [ ] Coupons/promotions — needed to run paid-traffic offers from day one
- [ ] Fixed-rate shipping config by CEP region — checkout cannot compute a total without it
- [ ] Pixel/tracking config (Meta, GA4, TikTok) — paid traffic is the entire acquisition model; launching without conversion tracking wastes ad spend from day one
- [ ] Home page (banner, grid, filters, sorting) — the primary paid-traffic landing surface
- [ ] PDP (gallery, price, variants, stock, social proof placeholder, buy now + add to cart, related products) — the secondary paid-traffic landing surface
- [ ] Cart (drawer + full page, coupon apply) — required before checkout
- [ ] Checkout (guest, CEP autofill, Pix + card, confirmation, live-status thank-you page) — the core conversion event
- [ ] Dashboard with basic metrics (sales, AOV, top products, pending orders) — minimum operational visibility
- [ ] Mobile-first responsive + image optimization/lazy loading — non-negotiable given mobile-heavy paid traffic
- [ ] Sticky add-to-cart bar (mobile) — cheap, high-leverage CRO win, ships alongside PDP
- [ ] Free-shipping progress bar — cheap, high-leverage CRO win, ships alongside cart

### Add After Validation (v1.x)

Add once the core funnel is proven to convert real paid traffic.

- [ ] Real customer reviews (collection + display, not fabricated) — triggers once there's order volume to solicit reviews from
- [ ] Abandoned cart recovery (email/WhatsApp) — triggers once checkout drop-off data shows meaningful recoverable volume
- [ ] Coupon auto-apply from URL/UTM — triggers once running multiple simultaneous ad campaigns with distinct offers
- [ ] Post-purchase/order-bump upsell — triggers once base checkout conversion is stable and AOV lift becomes the next lever
- [ ] A/B-testable home sections — triggers once there's enough traffic volume for a test to reach significance
- [ ] Real carrier shipping API (Correios/Melhor Envio) — triggers once fixed-rate shipping becomes a proven bottleneck (over/under-charging complaints)
- [ ] Final payment gateway integration (real Pix/card, replacing mock adapter) — triggers as soon as the owner decides on a provider (Mercado Pago/Pagar.me/Asaas)

### Future Consideration (v2+)

Defer until product-market fit and real usage patterns are established.

- [ ] Loyalty/points program — [needs repeat-customer volume to be worth building]
- [ ] Multi-user admin / RBAC — [only if a second operator is actually hired]
- [ ] Full in-admin analytics/BI — [GA4 + Ads Manager cover this; duplicating is low leverage]
- [ ] Multi-language/multi-currency — [only if expanding beyond Brazil]
- [ ] Marketplace/multi-vendor — [fundamentally different product; explicit out-of-scope decision already made]
- [ ] Native mobile app — [explicit out-of-scope decision already made]

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Product CRUD + variants/stock | HIGH | MEDIUM-HIGH | P1 |
| Theme/banner/home-section editor | HIGH | MEDIUM-HIGH | P1 |
| Order management | HIGH | LOW-MEDIUM | P1 |
| Shipping config (fixed rate) | HIGH | LOW-MEDIUM | P1 |
| Pixel/tracking config | HIGH | LOW-MEDIUM | P1 |
| PDP essentials | HIGH | MEDIUM-HIGH | P1 |
| Cart (drawer + page) | HIGH | MEDIUM | P1 |
| Checkout (guest, CEP, Pix, card, thank-you status) | HIGH | HIGH | P1 |
| Coupons/promotions | HIGH | MEDIUM | P1 |
| Dashboard metrics | MEDIUM | LOW-MEDIUM | P1 |
| Sticky add-to-cart bar | MEDIUM-HIGH | LOW | P1 |
| Free-shipping progress bar | MEDIUM-HIGH | LOW-MEDIUM | P1 |
| Real reviews/social proof | HIGH | MEDIUM | P2 |
| Abandoned cart recovery | MEDIUM-HIGH | MEDIUM-HIGH | P2 |
| Coupon auto-apply from URL | MEDIUM | LOW-MEDIUM | P2 |
| Post-purchase upsell | MEDIUM | MEDIUM-HIGH | P2 |
| A/B-testable home sections | MEDIUM | MEDIUM | P2 |
| Real carrier shipping API | MEDIUM | MEDIUM-HIGH | P2 |
| Real payment gateway (vs mock) | HIGH | MEDIUM (behind existing interface) | P2 (blocked on owner decision) |
| Loyalty/points program | LOW-MEDIUM | HIGH | P3 |
| Multi-user admin/RBAC | LOW | MEDIUM | P3 |
| Full in-admin BI/analytics | LOW | HIGH | P3 |
| i18n/multi-currency | LOW | HIGH | P3 |
| Marketplace/multi-vendor | N/A | VERY HIGH | Out of scope |
| Native mobile app | N/A | VERY HIGH | Out of scope |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

Reference patterns from established Brazilian/LatAm and global platforms commonly used by single-owner paid-traffic stores.

| Feature | Nuvemshop/Tray/Yampi (Brazilian SaaS) | Shopify + Brazilian payment apps | Our Approach |
|---------|----------------------------------------|-----------------------------------|--------------|
| Theme/banner customization | Drag-and-drop theme editor, template marketplace | Theme editor (Liquid/Online Store 2.0 sections), app-based banners | Constrained section-based editor stored in `store_settings`/DB tables — narrower but sufficient and fully owned (no vendor lock-in, no monthly SaaS fee) |
| Checkout | Native one-page checkout with Pix/boleto/card built in | Native Shopify checkout is not Pix-native; Brazilian merchants bolt on apps (e.g., PagBrasil, Yampi checkout) or use platforms with native Pix | Own multi-step (but minimal-field) checkout with `PaymentProvider` abstraction — avoids SaaS transaction fees and third-party redirect, matches project's "no redirect to third parties" core requirement |
| Shipping | Native Correios/Melhor Envio integration, real-time rate shopping | App-based (Frenet, Melhor Envio apps) | Fixed-rate table for v1, `ShippingProvider`-style abstraction for later real integration — matches small-catalog scale, avoids premature integration cost |
| Pixel/tracking setup | Built into admin settings, no-code field entry | Built into admin settings (Online Store > Preferences) plus app-based server-side tracking (Conversions API) | Same pattern: no-code ID entry in admin, stored in DB; standard events wired at PDP/cart/checkout build time |
| Coupons | Native coupon engine with rules (min order, expiry, type) | Native discount engine (percentage/fixed/free shipping/BOGO) | Equivalent scope (%, fixed, free shipping, validity, min order, usage limit) — matches table stakes, no need to exceed native platform capability |
| Cart | Drawer + page across both ecosystems | Drawer (theme-dependent) + page | Match this pattern — it's the converged standard |

## Sources

- Omniconvert, "eCommerce CRO: 26 Tips & Best Practices (2026)" — https://www.omniconvert.com/blog/ecommerce-cro/ (MEDIUM confidence, general CRO practices, cross-checked against known patterns)
- PhotonPay, "A Complete Guide to Brazil's E-commerce and Payment Landscape 2025" — https://www.photonpay.com/hk/blog/article/brazil-ecommerce-market-full-guide?lang=en (MEDIUM confidence, Pix adoption stats)
- Rebill, "9 Main Payment Methods in Brazil: 2026 Guide" — https://www.rebill.com/en/blog/main-payment-methods-in-brazil (MEDIUM confidence, Pix/card share of Brazilian e-commerce)
- Stripe, "A guide to Pix payments in Brazil" — https://stripe.com/resources/more/pix-replacing-cards-cash-brazil (MEDIUM-HIGH confidence, official payments provider content)
- EasyAppsEcom, "Sticky Add to Cart for Shopify: Best Practices + 8-15% Conversion Lift" — https://easyappsecom.com/guides/sticky-add-to-cart-best-practices (LOW-MEDIUM confidence, vendor blog claim on lift %, treat as directional)
- CommerceGurus, "17+ Best eCommerce Cart Drawers" — https://www.commercegurus.com/best-ecommerce-cart-drawers/ (MEDIUM confidence, pattern survey)
- ConvertCart, "The High-Converting Cart Page: 29 Real World Examples" — https://www.convertcart.com/blog/cart-page-designs (MEDIUM confidence)
- Popupsmart, "15 Announcement Bar Examples for Ecommerce in 2026" — https://popupsmart.com/blog/announcement-bar-examples (LOW-MEDIUM confidence)
- Domain knowledge of Brazilian e-commerce SaaS platforms (Nuvemshop, Tray, Yampi, VTEX) and their admin/storefront/checkout feature sets, plus ViaCEP (public Brazilian address lookup API) and CDC (Código de Defesa do Consumidor) consumer-protection considerations around fake urgency claims — used to cross-check and contextualize web findings against known, stable ecosystem patterns (MEDIUM-HIGH confidence, based on well-documented, stable market conventions rather than fast-changing specifics)

---
*Feature research for: Brazilian D2C e-commerce platform (storefront + admin + own checkout), single-owner, ~200 SKU catalog, paid-traffic acquisition*
*Researched: 2026-07-24*
