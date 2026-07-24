<!-- GSD:project-start source:PROJECT.md -->
## Project

**Minha Loja (nome provisório)**

Uma plataforma de e-commerce completa e própria (sem depender de SaaS tipo Shopify), com um painel administrativo (back-office) e uma loja (storefront) com checkout próprio, sem redirecionar o cliente para terceiros. É genérica o suficiente para vender qualquer tipo de produto físico (nicho ainda não definido), mas o catálogo inicial será pequeno (até ~200 produtos). Será usada com tráfego pago, então precisa ser rápida, mobile-first e otimizada para conversão.

**Core Value:** O dono da loja consegue cadastrar produtos, configurar a aparência da loja (cores, banners, layout) sem tocar em código, e o cliente consegue completar uma compra do zero até o pagamento (Pix ou cartão) dentro do próprio site, sem fricção.

### Constraints

- **Tech stack**: Next.js (App Router) + TypeScript + TailwindCSS no frontend; API Routes do Next.js (ou Nest/Express se necessário) no backend — definido pelo usuário
- **Banco de dados**: Supabase via Prisma ORM — definido pelo usuário
- **Storage de imagens**: S3-compatível (ex: Cloudflare R2) — definido pelo usuário
- **Autenticação**: Better Auth para admin (substitui NextAuth, que entrou em modo de manutenção — decisão tomada após pesquisa, confirmada pelo usuário); checkout como convidado para cliente
- **Deploy**: Vercel (frontend) + banco gerenciado — definido pelo usuário
- **Configurabilidade**: cores/fontes/banners/textos de destaque vêm de tabela `store_settings` no banco, nunca hardcoded — requisito explícito do usuário
- **Pagamento**: interface `PaymentProvider` desacoplada — gateway real só entra depois de decisão explícita do usuário
- **Ordem de construção pedida**: 1) schema Prisma 2) painel admin 3) loja/storefront 4) checkout
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 16.2.x (App Router) | Full-stack React framework, SSR/RSC, Route Handlers for APIs & webhooks | Already decided by user. Next.js 16 is current stable (since Oct 2025), ships React 19.2 by default, stable Turbopack (no longer dev-only alpha), and Partial Prerendering — ideal for a storefront that needs static-fast PDPs/home with dynamic cart/checkout islands. Confidence: HIGH |
| React | 19.2.x | UI library | Bundled default with Next.js 16. Server Components + Actions reduce client JS for a conversion-focused storefront. Confidence: HIGH |
| TypeScript | 5.7+ | Type safety across schema, API, UI | Already decided. Non-negotiable for a project this size (Prisma types, payment adapter contracts). Confidence: HIGH |
| Tailwind CSS | 4.x | Styling | Already decided. Tailwind v4's CSS-first `@theme` config and native CSS variable pipeline is a natural fit for the dynamic theme system requirement (colors/fonts driven from DB, not hardcoded). Confidence: HIGH |
| Prisma ORM | 7.9.x | Type-safe ORM over Postgres/Supabase | Already decided. **Important 2026 change:** Prisma 7 (stable since Nov 2025) made the query engine Rust-free (WASM) and now **requires a driver adapter** for every database — no more "just works" default. For Postgres/Supabase use `@prisma/adapter-pg`. Confidence: HIGH (verified via Prisma official docs) |
| Supabase (Postgres) | current managed Postgres 16/17 | Managed database | Already decided. Use Supabase strictly as **hosted Postgres** — do the actual data access through Prisma, not the Supabase JS client's query builder, to keep one source of truth for schema/migrations. Confidence: HIGH |
| Cloudflare R2 (S3-compatible) | — | Image/asset storage | Already decided. Use AWS SDK v3 (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`) against R2's S3-compatible endpoint for presigned uploads — R2 has zero egress fees, which matters for an image-heavy storefront. Confidence: HIGH |
| Vercel | — | Hosting/deploy | Already decided. Pairs natively with Next.js (ISR, Edge Middleware, Image Optimization). Confidence: HIGH |
### Authentication — flag for decision
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Better Auth** (recommended over NextAuth) | 1.x | Admin panel authentication | The project brief says "NextAuth (ou JWT)" leaving room to choose. As of early 2026, **Auth.js/NextAuth entered maintenance mode** — the Auth.js team merged into Better Auth's stewardship; Auth.js now receives security patches only, no new features. For a **greenfield** project in 2026, virtually every current comparison (LogRocket, makerkit, supastarter) recommends **Better Auth** over NextAuth for new builds: better Prisma adapter support, built-in session/JWT handling, 2FA/passkey support if ever needed, no vendor lock-in. Confidence: MEDIUM-HIGH (consistent across multiple 2026 sources, but this is a deviation from the user's stated default — flag explicitly in roadmap/plan-check) |
| next-auth (Auth.js) | 4.24.15 (stable) / 5.0.0-beta.32 (still beta) | Alternative if user prefers | Only pick this if the user has strong reasons (familiarity, existing patterns). Note v5 has been in beta for over a year with no clear GA date — don't build on the v5 beta for a new project; v4 is stable but explicitly in maintenance mode. Confidence: HIGH (version facts verified via npm registry) |
| Simple JWT (jose) via Route Handlers | — | Minimal alternative | Given the admin panel is single-user ("usuário único administrando a loja"), a hand-rolled JWT/session-cookie flow with the `jose` library is legitimate and arguably simpler than either auth framework — no multi-user/OAuth requirements exist yet. Confidence: MEDIUM (valid architectural option, not the ecosystem "standard" but appropriate for scope) |
### Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@prisma/adapter-pg` + `pg` | latest matching Prisma 7 | Postgres driver adapter for Prisma 7 | Mandatory with Prisma 7 against Supabase Postgres — configure `connection_limit` low (serverless) and use Supabase's pooled connection string (port 6543 / Supavisor) for runtime, direct connection (port 5432) only for migrations |
| `@tiptap/react` + `@tiptap/starter-kit` | 3.29.x | Rich text editor for product descriptions | Admin product form — wraps ProseMirror, React-native API, huge extension ecosystem (links, headings, lists). Faster to ship than Lexical for a standard CMS-style editor; use Lexical only if you anticipate needing Google-Docs-grade collaborative editing later (not a requirement here) |
| `react-easy-crop` | 6.2.x | Image crop UI before upload | Product photo upload flow — drag/zoom/rotate crop with output as pixel crop data, feed into a canvas step to produce the final cropped blob before uploading to R2 |
| `@dnd-kit/core` + `@dnd-kit/sortable` | 10.x | Drag-and-drop reordering | Reordering product photos (cover image + gallery order) and reordering banners/homepage sections. **Do not use `react-beautiful-dnd`** — see "What NOT to Use" |
| `zustand` | 5.0.x | Client-side cart state | Cart drawer + cart page state (items, quantities, coupon) — lightweight, no boilerplate, plays well with RSC (state lives only in client components), persists to `localStorage` via `zustand/middleware persist` for guest cart continuity across sessions |
| `react-hook-form` | 7.82.x | Form state/handling | Checkout steps (address, payment), admin product/category forms — uncontrolled-first, minimal re-renders, best-in-class Zod integration |
| `zod` | 4.x | Schema validation | Single source of truth for validation: product form schemas, checkout step schemas (CEP format, card fields), and Server Action/Route Handler input validation. Reuse the same schema client-side (RHF resolver) and server-side (validate before writing to DB or calling payment gateway) |
| `@hookform/resolvers` | latest (zod resolver) | Bridges Zod schemas into React Hook Form | Anywhere RHF + Zod are combined |
| `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` | v3.x (latest) | R2 upload via presigned URLs | Upload flow: client requests presigned PUT URL from a Route Handler, uploads directly to R2 (keeps large image bytes off your Vercel function), server persists the resulting object key in Prisma |
| `sharp` | latest | Server-side image processing | Optional: generate WebP variants / thumbnails on upload if you want server-side re-encoding in addition to client-side crop (recommended for consistent CDN-served WebP, per the CRO requirement in PROJECT.md) |
| `date-fns` | latest | Date handling | Banner scheduling (start/end dates), coupon validity windows, order timestamps — lighter than moment.js, tree-shakeable |
| `nuqs` | latest | URL search-param state | Storefront filters (category, price range, size) as shareable/bookmarkable URL state — standard pattern for Next.js App Router filter UIs, avoids prop-drilling filter state |
| `sonner` | latest | Toast notifications | "Added to cart", form errors, admin save confirmations |
### CEP / Shipping (Brazil-specific)
| Library/Service | Purpose | Notes |
|---|---|---|
| ViaCEP (public REST API, no SDK needed) | Auto-fill address from CEP at checkout | No official npm package needed — it's a plain `fetch('https://viacep.com.br/ws/{cep}/json/')` call from a thin server-side helper (avoids CORS/rate-limit issues and keeps the external call server-side). Free, no auth, well-established as the de facto standard for Brazilian CEP lookup. Confidence: HIGH |
| Fixed-rate table (Phase 1) | Shipping cost by region/CEP range | PROJECT.md explicitly scopes this as the MVP approach ("frete fixo por região/CEP") — a `shipping_rule` table (CEP prefix range → price/free-shipping threshold) is enough to ship and matches the CRO goal of showing calculated shipping without added complexity |
| Correios API (direct) — NOT recommended for v1 | Real-time freight calculation | Correios' own developer API requires enterprise contract/credentials (Portal Correios Desenvolvedores) and is known for inconsistent uptime/documentation. For a small catalog store, integrating it directly is disproportionate effort for v1 |
| Melhor Envio or SuperFrete API — recommended evolution path | Real-time multi-carrier freight calculation | Both aggregate Correios + Jadlog + others behind a single, well-documented API with free tiers, and are the current market standard for Brazilian e-commerce freight integration (used across Nuvemshop, WooCommerce, etc. ecosystems). When PROJECT.md's "evolução" phase for real freight calculation arrives, integrate one of these instead of Correios directly. Confidence: MEDIUM (based on market-adoption search evidence, not hands-on API verification — validate current API docs before implementation) |
### Payment Gateway Abstraction (Pix + Card, gateway-agnostic)
| Consideration | Finding | Confidence |
|---|---|---|
| Common shape across BR gateways | All three (Mercado Pago Checkout API/Orders API, Pagar.me v5 API, Asaas API) support: creating a Pix charge that returns a QR code image (base64) + "copia e cola" EMV payload string, and a separate charge type for tokenized card payments with installments (`parcelas`) | MEDIUM — verified via Mercado Pago's own Pix integration docs; Pagar.me/Asaas behavior confirmed via multiple comparison sources but not first-hand API docs |
| Async Pix flow | Pix payments are asynchronous: charge is created in `pending` state, then a **webhook** notifies you when it flips to `approved`/`paid`. Never trust client-side redirect alone — the webhook is the source of truth for order status | HIGH — this is standard behavior across Mercado Pago, Pagar.me and Asaas alike, and matches PROJECT.md's own requirement ("Webhook de pagamento atualizando status do pedido automaticamente") |
| Idempotency | All gateways recommend/require an idempotency key on charge creation to avoid duplicate charges on retry; webhooks can also be delivered more than once, so webhook handlers must be idempotent (check current order status before mutating) | HIGH |
| Suggested interface | Define the abstraction around a **domain-shaped result**, not a gateway-shaped one, so swapping gateways never touches checkout code: `interface PaymentProvider { createPixCharge(input): Promise<PixCharge>; createCardCharge(input): Promise<CardCharge>; getPaymentStatus(paymentId): Promise<PaymentStatus>; handleWebhook(rawRequest): Promise<WebhookResult> }` where `PixCharge` includes `{ qrCodeBase64, copyPasteCode, expiresAt, providerPaymentId }`, `CardCharge` includes `{ status, installments, providerPaymentId }`, and `WebhookResult` normalizes to `{ orderId, providerPaymentId, status: 'pending'|'approved'|'rejected'|'refunded' }` regardless of gateway-specific payload shape | Architectural recommendation, not sourced from a single doc — synthesized from common patterns across the three gateways' docs |
| Webhook route | Implement as a Next.js Route Handler (`app/api/webhooks/payment/route.ts`), not a Server Action (Server Actions are for same-origin form submissions, not external POSTs), with raw body signature verification per-provider before parsing | HIGH (Route Handlers are the correct Next.js primitive for external webhooks) |
| Mock/stub adapter | Implement a `MockPaymentProvider` first that simulates the same async pending→webhook flow (e.g., a dev-only endpoint or timer that "fires" the webhook) so checkout, order status, and webhook-handling code can be built and tested end-to-end before a real gateway is chosen | Matches PROJECT.md's explicit requirement; standard practice for this exact "gateway TBD" scenario |
| Which gateway to lean toward when the user decides | All three are reasonable candidates. Mercado Pago has the deepest brand recognition and documentation volume for Pix in Brazil; Pagar.me and Asaas are frequently cited as having simpler/cleaner transparent-checkout APIs and are popular with smaller merchants. This is a business/cost decision (rates, settlement speed, KYC requirements), not primarily a technical one — the `PaymentProvider` abstraction is what makes this decision safely deferrable | MEDIUM — general market positioning, not a rate/fee comparison (fees change and are quote-dependent, don't hardcode a recommendation without current quotes) |
### Dynamic Theme System (no redeploy)
| Approach | Detail | Confidence |
|---|---|---|
| Storage | `store_settings` table (already required by PROJECT.md) holds theme tokens: primary/secondary/CTA colors, font family, logo/favicon URLs | — |
| Delivery mechanism | In the root `app/layout.tsx` (Server Component), fetch theme settings from Prisma and inject them as **inline `<style>` with CSS custom properties** on `:root` (e.g., `<style>{`:root{--color-primary:${theme.primary}}`}</style>`) rendered server-side on every request — this avoids a build step entirely and updates on next request, not next deploy | HIGH — this is the standard, framework-native pattern for DB-driven runtime theming in Next.js App Router; multiple 2026 sources confirm CSS variables (vs CSS-in-JS or Sass) are the right primitive because Sass/CSS-in-JS compile at build time while CSS variables resolve at render/runtime |
| Avoiding a DB hit per request | Wrap the theme fetch in Next.js `unstable_cache` (or plain `fetch` cache semantics) tagged e.g. `tag: 'store-theme'`, and call `revalidateTag('store-theme')` from the admin's "save theme" Server Action — gives you instant propagation on save without hitting the DB on every storefront page load | MEDIUM-HIGH — standard Next.js caching primitive, applied here to this specific use case |
| Tailwind v4 integration | Tailwind v4's `@theme` directive can reference CSS variables (`--color-primary: var(--store-primary)`), so utility classes like `bg-primary` automatically follow the DB-driven variable without any Tailwind config rebuild | MEDIUM — Tailwind v4 CSS-first theming is new (2025) but this variable-reference pattern is the documented, intended use case |
| Fonts | If admin selects a font from a fixed allowed list (e.g., Google Fonts subset), use `next/font` with all candidate fonts pre-loaded at build time, then swap via a CSS variable pointing at the chosen font's CSS variable — true arbitrary user-uploaded fonts would require a different (heavier) loading strategy, not recommended for v1 | MEDIUM — architectural recommendation based on `next/font`'s known constraints (it needs font imports resolvable at build time) |
| Banners | Banner content/scheduling lives in DB (image URL from R2, text, link, start/end dates) and is rendered from a Server Component query filtered by current date — no CSS variable involved, this is just data-driven rendering, already the natural RSC pattern | HIGH |
## Installation
# Core (already decided, listed for completeness)
# ORM / DB
# Auth (recommended)
# Alternative: npm install next-auth@4   (avoid the v5 beta for a new project)
# Storage (R2 via S3-compatible SDK)
# Rich text editor
# Image crop
# Drag-and-drop reordering
# Cart / client state
# Forms & validation
# Utilities
# Dev tooling
## Alternatives Considered
| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|--------------------------|
| Better Auth | NextAuth/Auth.js v4 | If the user has an existing Auth.js codebase to migrate, or specifically wants to stick with the ecosystem they named in PROJECT.md — v4 (not v5 beta) is still a safe, stable, maintained-mode choice |
| Better Auth / NextAuth | Hand-rolled JWT (`jose`) | Given single-admin-user scope, this is genuinely viable and simpler — reconsider if the admin side is expected to stay single-user long-term |
| Zustand | Jotai | If cart/theme state naturally decomposes into many small independent atoms rather than a few cohesive "stores" — not the case here (cart, theme are each a cohesive store), so Zustand fits better |
| Zustand | React Context + useReducer | Only for very small state slices; avoid for cart because Context causes broad re-renders on every mutation, hurting perceived performance during checkout |
| Zod | Valibot | If bundle size becomes a measured problem (Valibot is <1KB vs Zod's larger footprint) — not a concern at this project's scale, and Zod's ecosystem depth (RHF resolvers, broad community examples) matters more here |
| Tiptap | Lexical | If future requirement emerges for real-time multi-admin collaborative editing of product descriptions — not a stated requirement (single admin user) |
| `@dnd-kit` | Pragmatic drag-and-drop (Atlassian) | Valid modern alternative, but dnd-kit has wider adoption, more tutorials/examples specifically for "sortable image grid" use cases, matching this project's exact need |
| Melhor Envio / SuperFrete (future) | Correios API directly | Only integrate Correios directly if you have an enterprise contract and dedicated ops bandwidth to handle its documentation/uptime quirks — disproportionate for a ~200-product store |
| Fixed-rate shipping (v1) | Real-time carrier API from day one | Only front-load real-time freight calc if launch requirements demand exact carrier pricing immediately — PROJECT.md explicitly scopes this as a v2 "evolução" |
## What NOT to Use
| Avoid | Why | Use Instead |
|-------|-----|--------------|
| `react-beautiful-dnd` | Deprecated by Atlassian, no longer maintained, React 19 compatibility is uncertain/unverified | `@dnd-kit/sortable` |
| NextAuth v5 beta (`next-auth@beta`) | Has been in beta for over a year with no announced GA date as of mid-2026; building production auth on an indefinite beta is a real risk | Better Auth (preferred) or NextAuth v4 (stable, maintenance-mode) |
| Prisma 6 or earlier for a **new** project started now | Prisma 7 has been stable since Nov 2025 and is the actively-developed line going forward (Rust-free engine); starting new on v6 means an inevitable, disruptive migration (driver adapters became mandatory, generator changed) shortly after launch | Prisma 7 with `@prisma/adapter-pg` from day one |
| CSS-in-JS libraries (styled-components, emotion) for the theme system | Struggle with React Server Components in App Router, add runtime overhead, and fight against Tailwind v4's build-time utility generation — the opposite of what a DB-driven-but-fast theme needs | Tailwind v4 `@theme` + native CSS custom properties injected server-side |
| Building the checkout UI to call gateway SDKs directly from components | Locks the codebase to one gateway's request/response shape, contradicting the explicit `PaymentProvider` abstraction requirement in PROJECT.md | Route Handlers/Server Actions that go through the `PaymentProvider` interface only |
| Integrating Correios' own developer API as the v1 shipping solution | Enterprise-oriented credentialing process, inconsistent documentation/uptime reported across multiple 2026 sources — high integration cost for a small catalog | Fixed-rate table for v1; Melhor Envio/SuperFrete for the real-time evolution phase |
| Storing theme values only in a client-side store (e.g., loading them via `useEffect` + fetch) | Causes a flash of default/unstyled theme (FOUC) on every page load, hurting the CRO goals PROJECT.md cares about | Fetch theme server-side in root layout and inject as inline `<style>` before first paint |
## Stack Patterns by Variant
- Its Pix + Card "Orders API" / Checkout API is well-documented in Portuguese and has the largest install base in Brazilian e-commerce — good default if documentation quality/support responsiveness matters most.
- Both are frequently cited as having a cleaner "transparent checkout" (fully embedded, no redirect) developer experience than Mercado Pago for pure API integrations — good default if minimizing gateway-specific glue code matters most.
- In all three cases, the `PaymentProvider` interface defined above should not need to change shape — only the adapter implementation.
- Revisit the Supabase connection-pooling configuration (Supavisor session vs transaction mode) and consider Prisma Accelerate for HTTP-based pooling if serverless function cold-start/connection-exhaustion becomes measurable.
## Version Compatibility
| Package A | Compatible With | Notes |
|-----------|------------------|-------|
| `prisma@7` / `@prisma/client@7` | `@prisma/adapter-pg` (matching major) | Driver adapter is mandatory in v7 — omitting it throws at `PrismaClient` construction time (`"Using engine type 'client' requires either 'adapter' or 'accelerateUrl'"`) |
| `next@16` | `react@19.2` / `react-dom@19.2` | Bundled/expected pairing; Next 16 assumes React 19, don't pin an older React alongside it |
| `better-auth` | Prisma adapter package (`better-auth`'s official Prisma adapter) | Confirm current adapter package name against Better Auth's docs at implementation time — this ecosystem is younger and adapter package names can shift |
| `tailwindcss@4` | PostCSS config | v4's CSS-first config (`@theme` in CSS, no `tailwind.config.js` requirement) changes setup compared to v3 tutorials — don't follow v3-era setup guides |
| `@dnd-kit/*` packages | Each other (core/sortable/utilities must match major version) | Install all three together, don't mix majors |
## Sources
- npm registry (registry.npmjs.org) — direct version verification for: next (16.2.11), prisma (7.9.0), zustand (5.0.14), react-hook-form (7.82.0), tailwindcss (4.3.3), @supabase/supabase-js (2.110.8), react-easy-crop (6.2.3), @aws-sdk/client-s3 (3.1095.0), @dnd-kit/sortable (10.0.0), @tiptap/react (3.29.0), next-auth (4.24.15 latest / 5.0.0-beta.32 beta), zod (4.4.3) — HIGH confidence
- [Prisma ORM 7 upgrade guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7) — HIGH confidence, verified driver-adapter requirement
- [Prisma 7 announcement](https://www.prisma.io/blog/announcing-prisma-orm-7-0-0) — release date (Nov 19, 2025) confirmation
- [Auth.js v5 migration discussion / GitHub](https://github.com/nextauthjs/next-auth/discussions/13252) and [Auth.js absorbed into Better Auth discussion](https://github.com/nextauthjs/next-auth/discussions/13252) — MEDIUM-HIGH, cross-referenced with multiple independent 2026 comparison articles (LogRocket, makerkit.dev, supastarter.dev)
- [Mercado Pago Pix integration docs](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/payment-integration/pix) — HIGH confidence for Mercado Pago-specific Pix flow (QR + copia-e-cola, async pending→approved)
- WebSearch (multiple queries, cross-referenced 3+ sources each): rich text editor comparisons (Tiptap vs Lexical), drag-and-drop library status (dnd-kit vs react-beautiful-dnd deprecation), state management (Zustand vs Jotai for cart), form validation (Zod vs Valibot ecosystem), Brazilian shipping platforms (Melhor Envio, SuperFrete, Correios direct API friction), dynamic CSS-variable theming patterns for Next.js App Router — MEDIUM confidence, not first-party docs but consistent across independent sources
- Note on gateway/shipping specifics: fee structures, exact API endpoints, and current onboarding requirements for Mercado Pago/Pagar.me/Asaas and Melhor Envio/SuperFrete were **not verified against live official API reference docs** in this pass — re-verify exact request/response shapes against official docs at the time the gateway/shipping decision is finalized and implementation begins (flagged LOW confidence on API-shape specifics only, not on the architectural recommendation to abstract them)
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
