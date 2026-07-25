---
phase: 04-checkout
plan: 03
subsystem: orders
tags: [orders, transactions, stock-atomicity, payment, prisma, vitest, tdd, server-only]

requires:
  - phase: 04-checkout
    plan: 01
    provides: "PaymentProvider interface, MockAdapter, getPaymentProvider() factory"
  - phase: 04-checkout
    plan: 02
    provides: "calculateShippingCost(cep), validateCoupon(code, subtotalCents, client?) with optional tx client"
provides:
  - "createOrder(input) Server Action — atomic stock decrement + Order/OrderItem/Payment creation + PaymentProvider charge, the single entry point all checkout UI plans call"
  - "ORDER_STATUS_FORWARD_MAP / isForwardTransition() — strict forward-only transition table shared by this flow and the future webhook handler (plan 04-06)"
  - "mapNormalizedToDbStatus(status) — shared NormalizedPaymentStatus -> PaymentStatus mapping, exported from create-order.ts, to be reused (not re-implemented) by plan 04-06's webhook handler"
affects: [04-04, 04-05, 04-06]

tech-stack:
  added: []
  patterns:
    - "Atomic conditional stock decrement: tx.productVariant.updateMany({ where: { id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } }) + count check, never a separate read-then-write"
    - "All order-creation writes (variant re-fetch, stock decrement, coupon validation, order+items create, coupon usedCount increment) happen inside one prisma.$transaction; a thrown typed error (StockConflictError / CouponInvalidError) inside the callback aborts the whole transaction for true all-or-nothing semantics"
    - "External PaymentProvider charge call happens strictly after the DB transaction commits — never inside an open transaction — per ARCHITECTURE.md guidance to avoid holding a DB transaction across a network call"
    - "Payment.status is always derived from the actual charge.status the provider returned via mapNormalizedToDbStatus(); Payment.provider is always read from provider.name — neither is ever a hardcoded literal in create-order.ts"

key-files:
  created:
    - src/server/orders/order-status.ts
    - src/server/orders/create-order.ts
    - src/server/orders/create-order.test.ts
  modified: []

key-decisions:
  - "mapNormalizedToDbStatus lives in create-order.ts (not a new shared file) and is exported for plan 04-06's webhook handler to import directly, since create-order.ts is the first place a normalized status is persisted and this avoids introducing an extra file for a single small function — plan 04-06 must import it from here rather than re-implementing the switch inline"
  - "ORDER_STATUS_FORWARD_MAP is a new, stricter sibling to Phase 2's advisory-only ORDER_STATUS_TRANSITIONS in update-order-status.ts — the Phase 2 file was left unmodified per the plan's explicit read_first instruction; this plan's map is the one plan 04-06's webhook handler will actually enforce"
  - "Variant not found in the live-fetched map (e.g., a stale/tampered variantId) is treated as a stock_conflict with available: 0, reusing the same typed error path rather than introducing a new error type/result variant"

patterns-established:
  - "Typed errors thrown inside a $transaction callback (StockConflictError, CouponInvalidError) are the mechanism for aborting the whole transaction while still returning a specific, UI-renderable discriminated-union result to the caller after the transaction promise rejects"

requirements-completed: [CHK-04]

duration: 20min
completed: 2026-07-25
---

# Phase 04 Plan 03: Atomic Order-Creation Transaction Summary

**`createOrder()` Server Action: atomic stock decrement via guarded `updateMany` inside one Prisma transaction (never overselling), server-recomputed pricing, coupon validation, then a post-commit `PaymentProvider` charge whose real `status`/`provider.name` are persisted verbatim on the `Payment` row — never a hardcoded guess.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-25
- **Tasks:** 1 (TDD: RED then GREEN)
- **Files modified:** 3 created, 0 modified

## Accomplishments

- `ORDER_STATUS_FORWARD_MAP` / `isForwardTransition()` (`order-status.ts`) — strict forward-only transition table, the authoritative counterpart to Phase 2's advisory-only admin map, ready for plan 04-06's webhook handler to enforce.
- `createOrder()` (`create-order.ts`) — the single atomic entry point every checkout UI plan calls:
  - Re-fetches live `ProductVariant` rows inside the transaction and computes `subtotalCents` from them only; client-submitted prices are never read.
  - Decrements stock via `tx.productVariant.updateMany({ where: { id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } })` and checks the returned `count`; any failure throws inside the transaction callback, which Prisma rolls back in full — true all-or-nothing for multi-item carts.
  - Validates an optional coupon atomically via `validateCoupon(code, subtotalCents, tx)`, using plan 04-02's `tx`-client seam.
  - Creates the `Customer` (guest upsert), `Order`, and `OrderItem` rows (with `productNameSnapshot`/`variantLabelSnapshot`/`priceCentsSnapshot`) inside the same transaction, and increments `Coupon.usedCount` if applied.
  - Calls `getPaymentProvider().createPixCharge`/`createCardCharge` **after** the transaction commits (never inside an open transaction), then persists a `Payment` row whose `status` is read from `mapNormalizedToDbStatus(charge.status)` and whose `provider` is read from `provider.name` — both are the exact revision-pass fixes the plan called for (a declined card is now stored as `rejected`, never a hardcoded `pending`; the provider identity is never the literal `"mock"`).
  - Returns a discriminated-union `CreateOrderResult` (`stock_conflict` with per-item details, `coupon_invalid` with reason, `shipping_invalid`, `empty_cart`, `payment_provider_error`, or `ok: true` with the full charge) so the checkout UI can render specific states without generic 500s.
- `mapNormalizedToDbStatus()` exported from `create-order.ts` for plan 04-06 to reuse verbatim.

## Task Commits

Followed TDD (RED -> GREEN):

1. `0a44250` test(04-03): add failing tests for createOrder atomic transaction (RED — 9 test cases, module didn't exist yet)
2. `d307edc` feat(04-03): add atomic order-creation transaction with accurate payment status (GREEN — `order-status.ts` + `create-order.ts`, 9/9 tests pass)

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified

- `src/server/orders/order-status.ts` — `ORDER_STATUS_FORWARD_MAP`, `isForwardTransition(from, to)`
- `src/server/orders/create-order.ts` — `CreateOrderInput`, `CreateOrderResult`, `mapNormalizedToDbStatus()`, `createOrder()`, `"use server"`
- `src/server/orders/create-order.test.ts` — 9 vitest cases: sufficient stock, insufficient stock (single + multi-item all-or-nothing), valid/invalid coupon, Pix charge + full-charge `rawPayload` persistence, card charge with installments, and the two revision-pass regression tests (declined card -> `rejected`, approved card -> `approved`, never a hardcoded status)

## Decisions Made

- `mapNormalizedToDbStatus` placed directly in `create-order.ts` (not a new shared module) since this is the first plan to persist a normalized status; exported so plan 04-06's webhook handler imports it rather than re-implementing the mapping — noted here explicitly so 04-06 can be cross-checked for consistency per the plan's instruction.
- Left Phase 2's `ORDER_STATUS_TRANSITIONS` (`update-order-status.ts`) untouched; this plan's `ORDER_STATUS_FORWARD_MAP` is a new, separate, strict map — the two serve different callers (manual admin override vs. the future enforced webhook path) and are intentionally not unified.
- A `variantId` absent from the live-fetched variant map (stale/tampered cart data) is folded into the same `StockConflictError`/`stock_conflict` result path with `available: 0`, rather than adding a new error kind, keeping the result union small and matching the plan's documented error set.

## Deviations from Plan

None — plan executed exactly as written, including the revision-pass fixes (Payment.status derived from `charge.status`, Payment.provider read from `provider.name`) that were already baked into the plan text.

## Issues Encountered

None. Full repo test suite (`npx vitest run`) passes 48/48 with no regressions in prior phases' tests. `npx tsc --noEmit` is clean.

## User Setup Required

None — no external service configuration required; builds entirely on the already-configured mock `PaymentProvider` from plan 04-01.

## Next Phase Readiness

- `createOrder()` is stable and ready for plan 04-04 (checkout UI shell) and 04-05 (payment/review steps) to call directly from a client form submission (`"use server"` Server Action).
- `mapNormalizedToDbStatus()` is exported and ready for plan 04-06's webhook handler to import for consistent status-mapping between the initial charge-creation write and later webhook-driven updates.
- The known v1 limitation (a `payment_provider_error` leaves an order in `awaiting_payment` with no `Payment` row, no auto-retry) is documented in-code and in this plan's threat model (T-04-08, disposition: accept) — no action needed from 04-04/04-05/04-06, but worth keeping in mind if a manual-retry admin action is ever requested later.
- No blockers.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 3 created files found on disk; both task commits (0a44250, d307edc) found in git log.
