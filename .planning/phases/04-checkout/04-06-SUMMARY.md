---
phase: 04-checkout
plan: 06
subsystem: payments
tags: [webhooks, idempotency, polling, pix, prisma, vitest, tdd, server-only]

requires:
  - phase: 04-checkout
    plan: 01
    provides: "PaymentProvider interface, MockAdapter, WebhookEvent shape"
  - phase: 04-checkout
    plan: 03
    provides: "ORDER_STATUS_FORWARD_MAP/isForwardTransition, mapNormalizedToDbStatus, createOrder"
  - phase: 04-checkout
    plan: 05
    provides: "Checkout wizard steps 1-4, submit flow routing to /checkout/obrigado/[orderId]"
provides:
  - "handleWebhookEvent(provider, event) — shared idempotent handler: PaymentEvent unique-constraint guard + forward-only Payment/Order transitions + rawPayload merge"
  - "POST /api/webhooks/mock — provider-specific webhook route, closes the loop with plan 04-01's dev-only mock-trigger route"
  - "GET /api/payment-status/[orderId] — reconciliation polling endpoint reusing handleWebhookEvent"
  - "regeneratePixChargeAction(orderId) — functional 'Gerar novo código' path"
  - "/checkout/obrigado/[orderId] — thank-you page with live-updating status (CHK-05)"
affects: ["04-07 (pixel events fire from this thank-you page once built)"]

tech-stack:
  added: []
  patterns:
    - "PaymentEvent unique-constraint-first idempotency: insert before any business logic, catch P2002 and return early"
    - "Single shared handleWebhookEvent function called by both the real webhook route and the reconciliation poll — no parallel status-update code path"
    - "Payment.rawPayload is always merged (spread existing + new fields), never overwritten wholesale, preserving the original charge shape (qrCodeBase64/qrCodeCopyPaste/expiresAt)"
    - "Client component receives server-fetched initial status as props, so first SSR paint already shows the correct heading — no flash before hydration"

key-files:
  created:
    - src/server/orders/handle-webhook-event.ts
    - src/server/orders/handle-webhook-event.test.ts
    - src/app/api/webhooks/mock/route.ts
    - src/app/api/payment-status/[orderId]/route.ts
    - src/server/orders/regenerate-pix-charge-action.ts
    - src/components/checkout/pix-panel.tsx
    - src/components/checkout/payment-status-poller.tsx
    - src/components/checkout/obrigado-status.tsx
    - src/app/(storefront)/checkout/obrigado/[orderId]/page.tsx
  modified: []

key-decisions:
  - "PAYMENT_STATUS_FORWARD_MAP defined locally in handle-webhook-event.ts (pending->[approved,rejected,refunded], approved->[refunded], rejected/refunded->[]), mirroring order-status.ts's ORDER_STATUS_FORWARD_MAP shape but scoped to PaymentStatus — a same-status event (no-op) and any status not in the forward list both return stale_or_backward without mutating"
  - "Payment lookup uses prisma.payment.findFirst({ where: { provider, providerPaymentId } }) rather than findUnique, since providerPaymentId alone is not @unique in the schema (only the compound [provider, providerPaymentId] is) — findFirst on the exact compound predicate is equivalent and avoids depending on Prisma's generated compound-key field name"
  - "Added src/components/checkout/obrigado-status.tsx — a client component not in the plan's files_modified list, but required by the plan's own architecture note ('driving the parent's rendered heading/badge via a callback prop'); a Server Component page cannot hold the client state PaymentStatusPoller needs to report back to, so this thin wrapper owns it (Rule 3 — blocking, documented as a deviation below)"
  - "PixPanel renders the mock adapter's QR via a plain <img> with a client-constructed data: URL, not next/image — the mock's qrCodeBase64 is a raw base64 string with no data: prefix (per mock-adapter.ts), and next/image would need the unoptimized prop for a data URL with no real benefit for an inline-generated image"

patterns-established:
  - "Idempotent webhook handling: unique-constraint insert first, catch P2002, then forward-only status-transition check, then merge-not-overwrite JSON persistence — reusable pattern for any future real-gateway webhook route"

requirements-completed: [CHK-05, CHK-06]

duration: 35min
completed: 2026-07-25
---

# Phase 04 Plan 06: Idempotent Webhook Handler + Polling + Thank-You Page Summary

**`handleWebhookEvent` — a single idempotent, forward-only, rawPayload-merge-safe function shared by the real webhook route and the reconciliation poll — plus a DB-sourced, live-polling thank-you page and a functional Pix-regeneration action, closing the mock-payment lifecycle loop end-to-end.**

## Performance

- **Duration:** ~35 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 9 (9 created, 0 modified)

## Accomplishments

- `handleWebhookEvent(provider, event)` (`handle-webhook-event.ts`) — the single shared idempotent handler:
  - Inserts the `PaymentEvent` row first (unique constraint on `[provider, providerEventId]`); catches a `P2002` violation and returns `{ processed: false, reason: "duplicate" }` without touching `Payment`/`Order` a second time.
  - Looks up the `Payment` by `[provider, providerPaymentId]`; returns `payment_not_found` if none exists, but the raw event is still durably recorded above (no silent drops).
  - Maps the normalized status via the imported `mapNormalizedToDbStatus` (from `create-order.ts`, never re-implemented) and enforces a local `PAYMENT_STATUS_FORWARD_MAP`; a same-status or backward/illegal transition returns `stale_or_backward` without mutating anything.
  - On a legal forward transition, merges the new webhook's raw payload into the *existing* `Payment.rawPayload` (`{ ...existing, lastWebhookRaw, lastWebhookProcessedAt }`) rather than overwriting it — the core revision-pass fix (Issue 3), regression-tested by Test 6.
  - Updates `Payment.status` and, only when the mapped status is `approved`, `Order.status` to `paid`, inside a single `prisma.$transaction`.
- `POST /api/webhooks/mock` — parses the raw body via `provider.verifyAndParseWebhook`, calls `handleWebhookEvent`, always responds `200` for any recognized outcome (only a genuinely unexpected error returns `500`). This is the route plan 04-01's dev-only `/api/dev/mock-payment/[providerPaymentId]` trigger route was already built to forward to — the mock payment lifecycle is now fully testable end-to-end.
- `GET /api/payment-status/[orderId]` — returns the DB status directly if already terminal-ish; otherwise reconciles via `provider.getPaymentStatus` and, if it differs from the DB, routes the update through the *same* `handleWebhookEvent` (constructing a synthetic `WebhookEvent` with a unique `reconcile_*` event id) — no parallel status-update logic exists anywhere in the codebase.
- `regeneratePixChargeAction(orderId)` (revision fix, Issue 4 — a real implementation, not a stub) — validates the order/payment exist, is Pix, and isn't already paid, calls `provider.createPixCharge` for a genuinely new charge, and persists it onto the *same* `Payment` row (never a new row), spreading the new charge's fields last so they supersede the expired ones while preserving any prior `lastWebhookRaw` audit trail underneath.
- `PixPanel` — QR (client-constructed `data:` URL from the mock's raw base64), copy-paste with a 2s "Copiado!" swap, live `mm:ss` countdown switching to Pending/Warning amber under 2 minutes, and on expiry a functional "Gerar novo código" button wired to the real Server Action (no `TODO`, no stub — restarts the countdown from the new `expiresAt` in place, no navigation).
- `PaymentStatusPoller` — 4s interval polling `/api/payment-status/[orderId]`, stops immediately on a terminal status or after a bounded 5-minute window (showing "Ainda processando..." if the window expires), reports changes to its parent via an `onStatusChange` callback.
- `ObrigadoStatus` (new file, see Decisions) + `/checkout/obrigado/[orderId]` — Server Component fetches order+payment from Prisma for the initial paint (heading variant is correct before hydration, no flash), client wrapper coordinates poller → heading/Pix-panel updates.

## Task Commits

1. **Task 1: Idempotent webhook handler + mock webhook route + polling/reconciliation route (TDD)** - `2d91441` (feat) — 6/6 vitest cases pass
2. **Task 2: Pix regeneration action + Thank-you page** - `8cdcdc5` (feat)

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified

- `src/server/orders/handle-webhook-event.ts` - `handleWebhookEvent`, `HandleWebhookResult`, local `PAYMENT_STATUS_FORWARD_MAP`
- `src/server/orders/handle-webhook-event.test.ts` - 6 vitest cases: fresh event, duplicate delivery, out-of-order/stale, unknown payment, expired mapping, rawPayload-merge regression
- `src/app/api/webhooks/mock/route.ts` - `POST` handler, always 200
- `src/app/api/payment-status/[orderId]/route.ts` - `GET` handler, reconciliation via `handleWebhookEvent`
- `src/server/orders/regenerate-pix-charge-action.ts` - `regeneratePixChargeAction`
- `src/components/checkout/pix-panel.tsx` - Pix QR/copy-paste/countdown/regenerate UI
- `src/components/checkout/payment-status-poller.tsx` - bounded polling + pending badge
- `src/components/checkout/obrigado-status.tsx` - client status coordinator (see Decisions)
- `src/app/(storefront)/checkout/obrigado/[orderId]/page.tsx` - thank-you page Server Component

## Decisions Made

See `key-decisions` in frontmatter for the `PAYMENT_STATUS_FORWARD_MAP` shape, the `findFirst` vs `findUnique` payment lookup, the added `obrigado-status.tsx` file, and the `<img>` vs `next/image` choice for the mock's QR data.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added `src/components/checkout/obrigado-status.tsx`, not listed in the plan's `files_modified`**
- **Found during:** Task 2, while implementing the thank-you page
- **Issue:** The plan's own action text for `payment-status-poller.tsx` says the poller must drive "the parent's rendered heading/badge via a callback prop or by owning the heading rendering itself." The thank-you page (`page.tsx`) is specified as a Server Component, which cannot hold the client-side state (`paymentStatus`, `orderStatus`, `pixCharge`) that a callback-driven poller needs to report back into. Without a client component to own that state, the poller's `onStatusChange` callback would have nowhere to route its updates.
- **Fix:** Added a small client component, `ObrigadoStatus`, that receives the server-fetched initial values as props (so the first SSR paint is already correct, avoiding a flash) and owns the `useState` that `PaymentStatusPoller`'s `onStatusChange` updates, then conditionally renders the heading variant, `PixPanel`, or the card-processing message.
- **Files modified:** `src/components/checkout/obrigado-status.tsx` (new), `src/app/(storefront)/checkout/obrigado/[orderId]/page.tsx` (renders it)
- **Verification:** `npx next build` succeeds, `/checkout/obrigado/[orderId]` compiles; `npx tsc --noEmit` clean.
- **Committed in:** `8cdcdc5` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** No behavior change from what the plan specified — this file exists solely to satisfy the plan's own stated architecture requirement for the poller's callback-driven parent-update pattern. All plan-listed files (`regenerate-pix-charge-action.ts`, `pix-panel.tsx`, `payment-status-poller.tsx`, `obrigado/[orderId]/page.tsx`) were built exactly as specified.

## Issues Encountered

The rawPayload-merge acceptance-criteria grep (`\.\.\.(payment\.rawPayload`) initially failed because the first-pass implementation wrapped the cast in a double-paren (`...((payment.rawPayload as ...) ?? {})`), which the grep pattern didn't match syntactically even though the merge logic itself was correct. Reformatted to the single-paren form (`...(payment.rawPayload as Record<string, unknown> ?? {})`) to match the plan's exact acceptance-criteria pattern — no logic change, cosmetic only. Verified with `npx tsc --noEmit` and the full vitest suite (54/54) after the change.

## User Setup Required

None — no external service configuration required. Builds entirely on the mock `PaymentProvider` from plan 04-01.

## Next Phase Readiness

- `handleWebhookEvent` is the single, stable, idempotent status-update entry point — any future real-gateway webhook route (`/api/webhooks/{provider}`) only needs its own `verifyAndParseWebhook` implementation and can call this same function.
- The full mock payment lifecycle is now testable end-to-end: `createOrder` → `/checkout/obrigado/[orderId]` → `/api/dev/mock-payment/[providerPaymentId]` (admin-gated dev trigger) → `/api/webhooks/mock` → `handleWebhookEvent` → live-updating thank-you page.
- Plan 04-07 (pixel events) can safely fire purchase-confirmation events from `/checkout/obrigado/[orderId]` once `orderStatus === "paid"`, since that page's status is now DB-sourced and reconciled independently of webhook delivery.
- No blockers.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 9 created files found on disk; both task commits (2d91441, 8cdcdc5) found in git log.
