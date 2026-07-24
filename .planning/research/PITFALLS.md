# Pitfalls Research

**Domain:** Brazilian e-commerce platform (custom storefront + admin + own checkout, Next.js App Router + Prisma + Supabase, paid-traffic focused)
**Researched:** 2026-07-24
**Confidence:** MEDIUM-HIGH (payment/webhook/DB patterns verified against multiple sources; Brazil-specific gateway behavior partly MEDIUM/LOW — verify against chosen gateway's docs once selected)

## Critical Pitfalls

### Pitfall 1: Checkout treats webhook delivery as "exactly-once" and gets duplicate/out-of-order events

**What goes wrong:**
Payment gateways (Mercado Pago, Pagar.me, Asaas, etc.) deliver webhooks **at-least-once**, not exactly-once, and **do not guarantee ordering**. A "payment approved" event can arrive twice (retries), or a stale "pending" event can arrive after "approved" and flip the order status backward. Naive handlers that do `if (order.status !== 'paid') { markPaid(); sendEmail(); }` will occasionally double-fire side effects (duplicate confirmation emails, double stock decrement, double fulfillment triggers) or regress a paid order to pending.

**Why it happens:**
Developers build the happy path first (one webhook = one event) and only discover duplication/out-of-order delivery in production once retries happen under real network conditions.

**How to avoid:**
- Persist every webhook event by its **provider-issued event ID** in a dedicated table (`payment_events`) with a **unique constraint** on that ID before doing any business logic. Let the DB unique constraint be the idempotency guard (insert → on conflict do nothing → if no row inserted, return 200 immediately without reprocessing).
- Model order/payment state as an explicit state machine (`aguardando_pagamento → pago → em_separacao → enviado → entregue` plus `cancelado`/`estornado`), and only allow forward transitions unless explicitly reversing (chargeback/refund). Reject/ignore transitions that would move status backward from a terminal-ish state.
- Respond `200 OK` to the gateway **fast** (persist the raw event, ack, then process async/in the same request but keep it under the gateway's timeout, e.g., <5s) — don't do slow work (emails, external calls) synchronously before acking, or the gateway will retry and compound the duplication problem.
- Always reconcile: expose a `getPaymentStatus` polling path (used by the "thank you" page and by a periodic reconciliation job) as source of truth, independent of webhooks, for the cases where a webhook is lost entirely.

**Warning signs:**
- No unique index/constraint on the webhook event id column.
- Handler logic reads current status then writes new status in two separate steps (check-then-act) instead of one atomic conditional update.
- No logging table of raw webhook payloads (can't debug "customer says they paid but order still shows pending").

**Phase to address:** Checkout phase (webhook handler + PaymentProvider), with the `payment_events` table designed in the Schema phase.

---

### Pitfall 2: Stock decrement race condition causes overselling of low-stock/variant items

**What goes wrong:**
Two customers checking out the same size/color at the same moment both pass a "stock > 0" check before either decrement is written, resulting in negative stock or selling more units than exist. This is especially likely for a small catalog (~200 products) being pushed via paid traffic, where a single ad can send a burst of concurrent buyers at one specific low-stock variant (e.g., a "last 2 units" promotion).

**Why it happens:**
The intuitive implementation is "read stock → check if enough → write new stock" across two round trips (application-level check, then a separate `UPDATE`), which is not atomic. This works fine in manual testing (one browser tab) and fails silently in production under concurrency.

**How to avoid:**
- Never do read-then-write in application code for stock. Do the check and decrement in **one atomic SQL statement**: `UPDATE product_variants SET stock = stock - 1 WHERE id = $1 AND stock >= 1` and check `rowCount`/affected rows — if 0 rows affected, treat as out-of-stock and fail the checkout step.
- With Prisma, use `updateMany` with a `where: { stock: { gte: quantity } }` clause (Prisma doesn't support conditional atomic decrements via `update`) and check the returned `count`; alternatively use `$transaction` with `$queryRaw` for `SELECT ... FOR UPDATE` when the atomic-`updateMany` pattern isn't expressive enough (e.g., multi-item cart needs all-or-nothing).
- For multi-item carts: wrap all decrements for the order in a single Prisma `$transaction` so either all variants have enough stock and all are decremented, or none are (avoid partially-fulfilled orders).
- Decide the decrement moment deliberately: decrementing at "order created / payment pending" (reserve) vs. only at "payment confirmed" trades off between blocking inventory for abandoned carts vs. risking overselling during the Pix payment window (which can be minutes). A pragmatic approach: soft-reserve stock for a short TTL (e.g., 15–30 min) when checkout starts, release the reservation if payment isn't confirmed in time, and hard-decrement on payment confirmation.

**Warning signs:**
- Stock update code that does a Prisma `findUnique` to check quantity, then a separate `update` call.
- No mechanism to release reserved stock for abandoned/expired Pix charges (stock silently "disappears" over time).
- Load-testing checkout with concurrent requests to the same low-stock SKU reveals negative stock values.

**Phase to address:** Schema phase (stock reservation model/fields), Checkout phase (atomic decrement logic + reservation expiry job).

---

### Pitfall 3: `store_settings` (theme/colors/banners) served from stale cache after admin edits

**What goes wrong:**
The requirement is "editor visual de tema... refletindo em tempo real sem deploy." If theme/settings data is fetched via Next.js `fetch` with default caching, or the storefront layout is statically generated/ISR'd with a long revalidation window, an admin can save new colors/banners and see nothing change on the live storefront for minutes — or, worse, see it change for themselves (their own request bypasses cache) while other visitors keep seeing old theme, causing inconsistent-looking QA ("it works for me").

**Why it happens:**
Next.js App Router caches aggressively by default (fetch cache, full route cache, router cache in the browser) and revalidation is per-tag/per-path and per-deployment-instance unless a shared cache handler is used. Developers test locally (no CDN edge cache) and don't notice staleness until deployed to Vercel with multiple regions/instances.

**How to avoid:**
- Tag every `store_settings`/theme/banner fetch with a Next.js cache tag (e.g., `store-settings`, `banners`) and call `revalidateTag()` from the admin's save action/API route immediately after a successful write — don't rely on time-based revalidation for anything an admin actively edits.
- For the root layout (where theme CSS variables are likely injected), avoid marking it fully static if it depends on `store_settings` — consider fetching settings in a fast, cached-but-tag-revalidated way rather than hardcoding at build time, since this project has no per-request personalization need but does have "instant after save" as an explicit requirement.
- Be aware that `revalidateTag` invalidates the tag but data is refetched **on next visit**, not proactively pushed — pair with `revalidatePath('/')`-style path revalidation on the routes that render the theme/banners so the very next request after a save is guaranteed fresh, not just "eventually fresh."
- If deploying multiple serverless instances/regions, the default cache is per-instance — validate that revalidation actually clears cache across all instances (Vercel's data cache is shared/global via its infrastructure, but self-hosted or custom cache handlers are not, by default).
- Apply CSS variables (primary/secondary/CTA colors, font) via a `<style>` tag or inline `style` on `:root` populated server-side from the DB value, not via a client-side fetch-after-mount, to avoid a flash of default theme (FOUC) on every page load.

**Warning signs:**
- Admin changes a color, refreshes the storefront, and still sees the old color for 30–60+ seconds.
- No `revalidateTag`/`revalidatePath` call anywhere in the admin's settings-save mutation.
- Theme CSS variables are set via `useEffect` client-side fetch (visible color flash on load, bad for CRO/LCP).

**Phase to address:** Storefront phase (theme rendering + cache tags), Admin phase (settings save action must trigger revalidation).

---

### Pitfall 4: `PaymentProvider` abstraction is designed around one gateway's shape, making gateway-swapping still require a rewrite

**What goes wrong:**
The project explicitly wants to defer the real gateway decision and build against a mock/stub `PaymentProvider` interface first. The common failure is designing that interface's method signatures and return types to leak one gateway's specific concepts (e.g., Mercado Pago's `preference_id`, or Pagar.me's specific card-hash/tokenization flow, or gateway-specific installment-fee tables) into the abstraction. When the real gateway is later chosen and it works differently, the "abstraction" doesn't actually decouple anything and checkout/schema need rework anyway.

**Why it happens:**
It's easiest to design an interface by mentally simulating "how would gateway X implement this," which silently encodes gateway X's assumptions (webhook payload shape, status enum values, installment/fee calculation ownership, whether card data is tokenized client-side or server-side) into the "generic" interface.

**How to avoid:**
- Design the interface around **domain concepts**, not gateway concepts: `createPixCharge(orderId, amountCents) -> { chargeId, qrCodeBase64, qrCodeCopyPaste, expiresAt }`, `createCardCharge(orderId, amountCents, installments, cardToken) -> { chargeId, status }`, `getPaymentStatus(chargeId) -> normalizedStatus`, `handleWebhook(rawPayload, headers) -> normalizedEvent`. The normalized status enum (`pending | approved | declined | refunded | chargedback`) must be defined by the app, and each real adapter is responsible for mapping its provider-specific statuses into this enum — never let a provider's raw status string flow into `orders.status`.
- Decide upfront where **card tokenization** happens: virtually every Brazilian gateway (Mercado Pago, Pagar.me, Stripe) requires that raw card numbers never touch your server — tokenization happens client-side via the gateway's JS SDK, and your server only ever receives a token/hash. The mock adapter should still simulate this flow (client gets a fake token) so the checkout UI is built against the *real* constraint from day one, not against a naive "POST card number to our API" shape that will need a checkout rewrite later.
- Decide upfront who computes **installment interest/fees** — some Brazilian gateways compute installment surcharge server-side based on merchant-configured rates, others expect the merchant to pass the final per-installment amount. Model this as a `getInstallmentOptions(amountCents) -> [{ installments, amountPerInstallment, totalAmount, hasInterest }]` method in the interface now, backed by a simple stub rule (e.g., no interest ≤3x, X% after), so checkout UI displays plausible parcelamento options without hardcoding a specific provider's math.
- Keep gateway credentials/config and webhook signature verification behind the adapter, never in shared checkout code, so swapping providers only means writing a new adapter class plus new env vars, not touching checkout components.

**Warning signs:**
- Interface methods that pass through raw gateway objects/strings to calling code instead of normalized types.
- Checkout page code that has `if (provider === 'mercadopago')` branches instead of always going through the interface.
- No normalized status enum — `orders.status` column stores whatever string the gateway happened to send.

**Phase to address:** Schema phase (normalized status enum, `payment_events`/`payments` tables), Checkout phase (interface design + mock adapter + tokenization-aware UI).

---

### Pitfall 5: Custom checkout skips PCI-relevant boundaries and rebuilds gateway UX badly

**What goes wrong:**
Building "checkout próprio" (not redirecting to a hosted page) is explicitly required here, which is the highest-risk part of the project from both a security and conversion standpoint. Common mistakes: (a) accepting raw card numbers on your own server/form without a gateway-hosted iframe/JS SDK for tokenization — this puts the project in PCI-DSS SAQ D territory, which is unrealistic for a small custom build; (b) rebuilding CVV/expiry validation, card brand detection, and installment display without matching what Brazilian shoppers expect (parcelamento options, "sem juros até Nx" messaging), hurting conversion; (c) not handling the case where the gateway's tokenization JS SDK fails to load (ad blockers, slow 3G) with no fallback/error state, silently breaking checkout for a fraction of paid-traffic visitors.

**Why it happens:**
"Own checkout" gets conflated with "own card form." Teams underestimate how much of the actual payment step must still be delegated to the gateway's SDK even in a fully custom-styled checkout.

**How to avoid:**
- Use the gateway's official checkout SDK/JS for card field tokenization even inside your fully custom-styled, single-page checkout (Mercado Pago's "Checkout API"/"Secure Fields", Pagar.me's `pagarme.js`, etc. all support this "transparent checkout" pattern) — your server never sees raw PAN/CVV, only a token. This keeps you at PCI SAQ A/A-EP instead of SAQ D.
- Build the checkout UI to degrade gracefully if the tokenization script fails to load: detect load failure, show a clear retry/fallback message rather than a broken submit button — worth testing explicitly since this directly costs paid-traffic conversions.
- Get Brazilian parcelamento UX right from the start: show total price with "ou 3x sem juros" type messaging near the price on the PDP (a CRO expectation in Brazil), and on the payment step show the full table of installment options with total cost per option, not just a dropdown of numbers.
- Never store CVV, even encrypted, even temporarily in logs — audit request logging middleware to ensure it doesn't accidentally log full checkout request bodies.

**Warning signs:**
- Card number/CVV fields are plain `<input>` elements posting to your own API route instead of being mounted via the gateway's secure iframe/JS fields.
- No error state designed for "tokenization script failed to load."
- Server logs or error-tracking tool (Sentry, etc.) configured to capture full request bodies on the checkout API routes.

**Phase to address:** Checkout phase.

---

### Pitfall 6: Card chargebacks and anti-fraud handled as an afterthought

**What goes wrong:**
Brazilian card chargebacks are common (fraud, "não reconheço a compra," or buyer's remorse disguised as fraud claims) and most gateways put the **liability on the merchant by default** unless an explicit "chargeback protection"/anti-fraud program is enabled and its requirements (shipping proof, delivery confirmation, documentation) are met. Teams that don't design the order/shipment data model to capture what the gateway's protection program requires (tracking code, delivery proof, IP/device data at time of purchase) end up unable to contest chargebacks later, eating the loss twice (product + chargeback fee).

**Why it happens:**
Anti-fraud/chargeback handling feels like a "gateway problem" and gets no design attention during schema/checkout phases, only becoming visible once real chargebacks start arriving in production.

**How to avoid:**
- Capture and persist fraud-relevant metadata at checkout time regardless of which gateway is eventually chosen: purchaser IP, user agent, billing address/CPF match with shipping address, device fingerprint if the gateway's SDK provides one (most anti-fraud tools require this to be collected client-side and sent with the charge request).
- Persist the delivery tracking code and delivery confirmation/date on the order (already planned per PROJECT.md — "atualização manual de status + código de rastreio") — this is exactly the evidence needed to contest "item not received" chargebacks.
- Model `orders.status` to include a `charged_back`/`estornado` terminal-ish state distinct from `cancelado`, with a linked reason and evidence-submission tracking, so the admin has a place to document dispute responses instead of losing this in email threads.
- Decide early whether to enroll in the gateway's chargeback-protection/guarantee program (most major Brazilian gateways offer one for a fee/rate); if so, the schema/checkout flow must capture whatever fields that program requires.

**Warning signs:**
- No fields on the order for IP address, device info, or fraud-analysis reference ID from the gateway.
- No distinct order status for disputes/chargebacks — they get lumped into "cancelado."

**Phase to address:** Schema phase (order/payment metadata fields), Checkout phase (capture IP/device data), Admin phase (dispute status + evidence tracking UI).

---

### Pitfall 7: Prisma + Supabase connection exhaustion under serverless load

**What goes wrong:**
On Vercel, each serverless function invocation can open a new DB connection. Without a pooler configured correctly, moderate concurrent traffic (exactly the scenario a paid-traffic launch produces) exhausts Postgres's connection limit, causing intermittent `too many connections` errors — often first appearing during a traffic spike from an ad campaign, i.e., the worst possible time.

**Why it happens:**
Development/local testing has low concurrency and a single long-lived process, so this never surfaces until real traffic hits production.

**How to avoid:**
- Use Supabase's connection pooler (PgBouncer, transaction mode, typically port 6543) for the `DATABASE_URL` used by the app at runtime, and the **direct** connection (port 5432) only for Prisma Migrate/`prisma db push`, per Supabase+Prisma's documented setup (`DATABASE_URL` pooled + `DIRECT_URL` direct).
- Instantiate a single `PrismaClient` per process using the standard Next.js singleton pattern (cache on `globalThis` in dev to survive hot-reload) — never `new PrismaClient()` per request/handler.
- In serverless/edge-adjacent environments, start with a conservative `connection_limit` (e.g., 1) on the pooled connection string and increase only if measured latency requires it, rather than assuming defaults are safe.
- Load-test the checkout and PDP endpoints (the ones paid traffic will hit hardest) before launch, specifically watching for connection errors under concurrency, not just response times.

**Warning signs:**
- `DATABASE_URL` points directly at port 5432 (no pooler) in production env vars.
- Prisma client instantiated inline in API route files rather than imported from a shared `lib/prisma.ts` singleton.
- Errors like `FATAL: sorry, too many clients already` or Prisma `P1017`/`P2024` (connection pool timeout) appearing in logs only under load, not locally.

**Phase to address:** Schema phase (Prisma setup: singleton client, pooled vs direct URL config) — must be right from the very first phase since it's foundational.

---

### Pitfall 8: ViaCEP treated as a guaranteed-uptime dependency with no fallback

**What goes wrong:**
ViaCEP is a free, best-effort service with no SLA — it has documented outage history. If the checkout's address step hard-depends on it (blocking the "próximo" button until ViaCEP responds), any ViaCEP downtime or slowness directly blocks every checkout on the site — a single point of failure for 100% of revenue, which is unacceptable for a paid-traffic-funded store.

**Why it happens:**
ViaCEP is free, simple, and "just works" in development, so teams treat it as reliable without ever testing the failure path.

**How to avoid:**
- Always allow manual entry of address fields (street, neighborhood, city, state) as an explicit fallback/override, not just auto-fill-then-lock — never let a failed/slow CEP lookup block checkout completion.
- Set an aggressive client-side timeout (e.g., 2–3s) on the ViaCEP call; on timeout/error, fall back automatically to manual fields with a clear message, rather than spinning indefinitely.
- Consider a secondary CEP API (e.g., BrasilAPI, which aggregates multiple sources) as an automatic fallback before dropping to full manual entry, given this is a revenue-critical path.
- Cache successful CEP lookups (client or server-side, keyed by CEP) briefly to reduce repeat calls and reduce exposure to ViaCEP flakiness on retries/back-navigation during checkout.

**Warning signs:**
- Checkout "continue" button is disabled until ViaCEP responds successfully, with no manual override visible.
- No timeout configured on the ViaCEP fetch (default fetch has no timeout — a hung request blocks the UX indefinitely).

**Phase to address:** Checkout phase (address step).

---

### Pitfall 9: Slow LCP and heavy client JS quietly destroy paid-traffic ROAS

**What goes wrong:**
Since traffic is 100% paid (Meta/Google/TikTok), every second of extra load time directly reduces conversion rate and therefore ROAS — this is not a generic "nice to have" performance concern but a direct cost multiplier. Common mistakes: unoptimized/non-lazy hero and product images (biggest LCP culprit on PDP/home), shipping the full theme editor/admin bundle code to the storefront by accident (shared component libraries not code-split), client-side data fetching for above-the-fold content (theme colors, banners, first product grid) causing layout shift and delayed paint, and not preloading/priority-loading the LCP image.
Mobile checkout friction compounds this: since this is mobile-first paid traffic, a checkout that requires many taps/fields, doesn't support autofill (missing proper `autoComplete`/`inputMode`/`type` attributes), or triggers layout jank when the mobile keyboard opens will directly increase drop-off exactly at the highest-intent moment.

**Why it happens:**
Performance is deprioritized relative to "make the feature work," and image/bundle optimization is treated as post-launch polish rather than a phase-0 requirement — despite the PROJECT.md explicitly stating performance/CRO must be considered from the start.

**How to avoid:**
- Use `next/image` everywhere for product/banner images with correct `sizes`, and mark the actual LCP image (hero banner or first product image) with `priority` — don't lazy-load anything above the fold.
- Store and serve images already optimized (WebP/AVIF) from the S3-compatible/R2 storage, generating multiple sizes at upload time in the admin rather than relying purely on on-the-fly transforms.
- Render theme colors/banners/first product grid via Server Components with direct DB/cached fetch (see Pitfall 3) rather than client-side `useEffect` fetches, to avoid layout shift and to keep LCP fast.
- On checkout forms, use correct `autoComplete` (`cc-number`, `postal-code`, `tel`, etc.), `inputMode="numeric"` for CEP/card/CPF fields, and design for one-thumb mobile use with a sticky "continuar"/CTA button so the primary action is always reachable without scrolling.
- Budget and measure: track Core Web Vitals (LCP, CLS, INP) in production (e.g., via Vercel Analytics or a real-user-monitoring tool) from the first storefront deploy, not just as a pre-launch checklist item, since paid ad platforms (Google especially) also factor page experience into ad quality score/cost.

**Warning signs:**
- Product/banner images served as plain `<img>` tags or without explicit width/height (causes CLS).
- Lighthouse/PageSpeed LCP > 2.5s on PDP or home on mobile/3G throttling.
- Checkout form fields missing `autoComplete`/`inputMode`, forcing manual typing of CEP, card number, CPF.

**Phase to address:** Storefront phase (image pipeline, Server Component rendering of above-fold content), Checkout phase (mobile form UX).

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|--------------------|-----------------|------------------|
| Decrement stock only on webhook "paid" event, skip reservation-on-checkout-start | Simpler MVP logic | Overselling during Pix payment window (minutes-long) when multiple buyers hit last unit | Only if catalog has healthy stock buffers everywhere; never for "last unit" promo items |
| Store gateway's raw status string directly on `orders.status` | Faster to ship checkout v1 with mock adapter | Breaks `PaymentProvider` abstraction promise; rewrite needed when swapping/adding a gateway | Never — normalize from day one, cost to do it right is near-zero |
| Poll payment status client-side instead of building webhook handler first | Avoids dealing with webhook signature verification early | Webhooks are still required for reliability (browser tab closed, user leaves) — polling alone misses conversions and delays order fulfillment | Acceptable only as a *supplement* to webhooks (for instant UI feedback on the "obrigado" page), never as the sole mechanism |
| Skip CEP fallback/manual entry, ViaCEP-only | Less UI to build | Full checkout outage during any ViaCEP downtime | Never for a paid-traffic revenue-critical checkout |
| Hardcode initial theme colors/copy instead of wiring `store_settings` end-to-end from phase 1 | Faster storefront v1 | Requires retrofitting cache-tag/revalidation plumbing later, plus admin trust erodes if "no-code theme editing" doesn't actually work | Acceptable briefly within Schema/Admin phase before Storefront phase starts, never past it |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|-----------------|-------------------|
| Payment gateway webhooks | Trusting webhook payload without verifying signature/HMAC | Verify the gateway's signature header on every webhook request before touching the DB; reject unsigned/invalid requests with 4xx, don't process them |
| Payment gateway card tokenization | Posting raw card data to your own backend | Mount gateway's official secure card fields/JS SDK in the checkout UI; server only ever handles tokens |
| ViaCEP | Treating it as always-available, no timeout | Client-side timeout + manual address fallback + optional secondary CEP API |
| Supabase (Postgres) | Connecting directly (port 5432) from every serverless invocation | Use PgBouncer/transaction-mode pooled connection string for the app; direct URL only for migrations |
| Image storage (R2/S3) | Uploading originals and transforming on every request | Generate optimized sizes/formats at upload time in the admin; serve via `next/image` with a configured remote loader |
| Pixels (Meta/GA4/TikTok) config from `store_settings` | Injecting pixel IDs client-side without consent/PII scrubbing, or firing "Purchase" event twice (client + webhook-triggered server event) | Fire purchase conversion events server-side (or with deduplication event IDs) tied to the confirmed payment webhook, not just client-side on the "thank you" page load, to avoid double-counting and to survive ad blockers |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| No connection pooling for Prisma/Supabase | Intermittent 500s under load, `too many connections` in logs | PgBouncer pooled URL + Prisma singleton + conservative `connection_limit` | First real traffic spike (ad campaign launch), not in dev |
| Store settings/theme fetched without cache tags | Every page render re-queries `store_settings` table | Cache with `fetch`/`unstable_cache` + tag, revalidate only on admin save | Noticeable once product/category pages scale past a handful, and under concurrent load |
| Row-level lock (`SELECT ... FOR UPDATE`) on stock for every checkout | Checkout latency climbs, contention on popular SKUs | Prefer atomic `UPDATE ... WHERE stock >= qty` (no explicit lock) for single-item decrements; reserve `FOR UPDATE`/transactions only for multi-item atomic carts | Under concurrent bursts on the same few popular SKUs (exactly what a paid ad campaign produces) |
| Unoptimized image delivery from R2 | High LCP, poor PageSpeed score, high ad cost-per-click inefficiency | Pre-generate WebP/AVIF sizes at upload, `next/image` with `priority` on LCP image | Immediately visible in Lighthouse; compounds as catalog/banner count grows |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Accepting raw card PAN/CVV on your own server | PCI-DSS SAQ D exposure, massive liability if breached | Use gateway's tokenization SDK; server never touches raw card data |
| No signature verification on payment webhooks | Attacker can POST a fake "payment approved" webhook and get free orders marked paid | Verify HMAC/signature per gateway docs on every webhook request before any DB write |
| Logging full request bodies on checkout/webhook routes | CVV, tokens, or PII leak into logs/error trackers | Redact/allowlist logged fields; explicitly scrub checkout & webhook routes in logging middleware |
| Admin routes protected only by client-side checks | Unauthenticated access to `/admin` CRUD/settings | Enforce auth in middleware/server (NextAuth session check) on every admin route and API handler, not just UI-level redirect |
| Exposing internal order/payment IDs sequentially (`/order/123`) | Order enumeration by competitors/attackers (info leak: volume, values) | Use non-sequential IDs (UUID/cuid) for anything customer-facing; keep sequential numbers internal-only if needed for support |
| Guest checkout without rate limiting | Card-testing/fraud bots probing the checkout with stolen card numbers | Rate-limit checkout/payment-creation endpoints per IP/session; add basic bot detection (honeypot, timing) especially on the card-charge endpoint |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-------------------|
| Checkout blocks on ViaCEP with no manual fallback | Customer stuck, abandons cart | Always allow manual address entry as fallback |
| Installments shown as raw dropdown numbers with no total-cost breakdown | Customer can't tell true cost, distrust, cart abandonment | Show per-installment amount and total cost for each option (Brazilian shoppers expect explicit "3x sem juros" style clarity) |
| Theme "real-time" edit is actually delayed by cache | Admin loses trust in the no-code promise, may ask for a "fake" deploy/refresh workaround | Wire cache revalidation correctly from the start (Pitfall 3) so the promise is actually true |
| Mobile checkout forms without proper input types/autofill | Slow, error-prone manual typing, high mobile drop-off | Correct `autoComplete`/`inputMode`/`type` attributes on every field, sticky CTA |
| Pix QR code page with no visible countdown/expiry or "já paguei" manual refresh | Customer unsure if payment "worked," repeatedly refreshes or abandons | Show expiry countdown, auto-poll status quietly in background, and give clear "aguardando confirmação" vs "expirado" states |

## "Looks Done But Isn't" Checklist

- [ ] **Pix checkout:** Often missing reservation/expiry handling — verify stock is released (or was never decremented) if the Pix charge expires unpaid.
- [ ] **Webhook handler:** Often missing signature verification and idempotency (unique constraint) — verify by sending the same webhook payload twice and confirming no duplicate side effects.
- [ ] **`store_settings` theme editor:** Often missing cache invalidation — verify by editing a color in the admin and checking the storefront in an incognito window (not the admin's own session) within a few seconds.
- [ ] **Stock decrement:** Often missing atomicity — verify with a script that fires N concurrent "buy last unit" requests and confirms only one succeeds.
- [ ] **PaymentProvider mock adapter:** Often missing realistic normalized statuses/tokenization flow — verify the mock forces the checkout UI to handle "declined," "pending," and "expired" states, not just "approved."
- [ ] **CEP/shipping step:** Often missing manual fallback — verify by simulating a ViaCEP timeout/500 and confirming checkout can still proceed.
- [ ] **Chargeback/dispute handling:** Often missing entirely in v1 — verify the order model has a place to record a dispute status and evidence, even if the UI is minimal.
- [ ] **Image pipeline:** Often missing responsive sizes/format optimization — verify uploaded images are served as WebP/AVIF with `next/image`, not original JPEG/PNG passthrough.
- [ ] **Admin auth on API routes:** Often protected only in UI, not on the underlying API handler — verify by calling admin API endpoints directly (curl/Postman) without a session cookie.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|----------------|------------------|
| Overselling discovered post-launch | MEDIUM | Add atomic `updateMany` guard immediately; manually contact affected customers for oversold items (refund or backorder), add stock buffer as short-term mitigation |
| Stale theme cache in production | LOW | Add `revalidateTag`/`revalidatePath` calls to admin save actions; force one manual `revalidate` deploy to clear existing staleness |
| PaymentProvider abstraction leaked gateway-specific shapes | HIGH | Introduce a normalization layer between the adapter and the rest of the app before adding a second gateway; requires touching every call site that consumed the leaked shape — budget real time for this, don't treat as trivial |
| Connection pool exhaustion in production | MEDIUM | Switch `DATABASE_URL` to pooled (PgBouncer) connection string, redeploy, verify Prisma singleton pattern is in place; may require brief downtime/restart |
| Chargebacks arriving with no evidence captured historically | HIGH (for past orders), LOW (going forward) | Accept losses on already-placed orders lacking evidence; ship IP/device/tracking capture immediately for all new orders |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|-------------------|----------------|
| Webhook duplication/out-of-order | Checkout phase (schema support in Schema phase) | Send same webhook twice in test, confirm single side-effect; send out-of-order events, confirm status doesn't regress |
| Stock overselling | Schema phase (reservation fields) + Checkout phase (atomic decrement) | Concurrency test on a single low-stock SKU |
| Stale `store_settings` cache | Admin phase (save action) + Storefront phase (cache tags) | Edit theme in admin, verify storefront (fresh session) updates within seconds |
| Leaky `PaymentProvider` abstraction | Schema phase (normalized enums) + Checkout phase (interface design) | Swap mock adapter for a second fake adapter with different raw shapes; confirm zero changes needed outside the adapter file |
| Custom checkout PCI exposure | Checkout phase | Confirm no raw card fields are plain `<input>` posting to your own API; confirm SDK/tokenization is used even with mock provider stubbed appropriately |
| Chargeback/anti-fraud data gaps | Schema phase (metadata fields) + Checkout phase (capture) + Admin phase (dispute UI) | Review order record for IP/device/tracking fields present on a completed test order |
| Prisma/Supabase connection exhaustion | Schema phase (initial Prisma+Supabase setup) | Load test checkout endpoint with concurrent requests before launch, watch for connection errors |
| ViaCEP single point of failure | Checkout phase (address step) | Simulate ViaCEP timeout/error in test, confirm manual entry still allows checkout completion |
| Slow LCP / mobile checkout friction | Storefront phase (images, rendering) + Checkout phase (form UX) | Lighthouse/PageSpeed audit on mobile before launch; manual mobile device test of full checkout flow |

## Sources

- [Payment Webhooks Will Lie To You — DEV Community](https://dev.to/mickyarun/payment-webhooks-will-lie-to-you-heres-how-we-built-ones-that-dont-in-nestjs-30g9) — webhook idempotency, at-least-once delivery, check-then-act race condition (MEDIUM confidence, cross-checked with multiple sources)
- [Webhook Idempotency and Deduplication — Hooklistener](https://www.hooklistener.com/learn/webhook-idempotency-and-deduplication) — unique constraint pattern for idempotent webhook handling
- [billing webhook race condition solution guide](https://excessivecoding.com/blog/billing-webhook-race-condition-solution-guide) — out-of-order event handling
- [Supabase Connection Pooling with PgBouncer on Vercel Serverless](https://dev.to/mahdi_benrhouma_fe1c6005/supabase-connection-pooling-with-pgbouncer-on-vercel-serverless-1o33) — pooled vs direct URL setup (MEDIUM-HIGH confidence, matches Supabase official docs)
- [Prisma Connection Pool Exhausted on Vercel — Fix Guide](https://humansfix.ai/guides/v0/prisma-connection-pool-exhausted-vercel)
- [Supabase Docs — Troubleshooting Prisma errors](https://supabase.com/docs/guides/database/prisma/prisma-troubleshooting) — official (HIGH confidence)
- [Prisma Docs — Database connections](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections) — official (HIGH confidence)
- [Mercado Pago — Prevenção de chargeback](https://empresas.mercadopago.com.br/vendas-com-mercado-pago-o-que-sao-chargebacks-e-o-que-fazer-ao-recebe-los) — official gateway docs on chargeback liability (MEDIUM-HIGH, gateway-specific, verify against chosen provider)
- [Mercado Pago — Antifraude, redução de recusas](https://empresas.mercadopago.com.br/antifraude-saiba-como-reduzir-recusas-cartao-no-e-commerce) — official
- [Pagar.me/Stone — Garantia de Chargeback](https://conteudo.stone.com.br/garantia-de-fraude/) — official
- [Blog Hub do Desenvolvedor — Melhores APIs de CEP 2026](https://blog.hubdodesenvolvedor.com.br/melhores-apis-cep-comparativo-2026/) — ViaCEP reliability comparison (MEDIUM confidence, single blog source but corroborated by GitHub issue history)
- [ViaCEP status history — foradoar.org](https://foradoar.org/viacep.com.br) — uptime history
- [Next.js Docs — revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag) — official (HIGH confidence)
- [Next.js Docs — How Revalidation Works](https://nextjs.org/docs/app/guides/how-revalidation-works) — official (HIGH confidence), notes on multi-instance cache handler gotcha
- [Arkency Blog — Handling Concurrency with Database Locks and SKIP LOCKED](https://blog.arkency.com/handling-concurrency-with-database-locks-and-skip-locked/) — inventory race condition patterns
- [Prisma row locking discussion — Answer Overflow](https://www.answeroverflow.com/m/1299770877004746764) — Prisma-specific atomic update / `$queryRaw FOR UPDATE` guidance (MEDIUM confidence, community source)
- [Medium — How I Eliminated Inventory Race Conditions in a Production E-Commerce System](https://medium.com/@chaturvediinitin/how-i-eliminated-inventory-race-conditions-in-a-production-e-commerce-system-2302ba81846b)
- General PCI-DSS/tokenization guidance and Brazilian gateway checkout-transparente conventions (Mercado Pago Checkout API / Secure Fields, Pagar.me pagarme.js) — MEDIUM confidence based on training knowledge of these SDKs; **verify exact current API/SDK names against the chosen gateway's docs once selected, before implementation.**

---
*Pitfalls research for: Brazilian e-commerce platform (custom checkout, Pix/card, Next.js + Prisma + Supabase, paid traffic)*
*Researched: 2026-07-24*
