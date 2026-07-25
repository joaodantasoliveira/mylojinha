---
phase: 04-checkout
plan: 05
subsystem: ui
tags: [checkout, payments, installments, coupons, zustand, radio-group, tokenization]

# Dependency graph
requires:
  - phase: 04-checkout
    plan: 01
    provides: "PaymentProvider interface, MockAdapter, getPaymentProvider()"
  - phase: 04-checkout
    plan: 02
    provides: "validateCoupon(code, subtotalCents, client?)"
  - phase: 04-checkout
    plan: 03
    provides: "createOrder(input) atomic Server Action, CreateOrderResult discriminated union"
  - phase: 04-checkout
    plan: 04
    provides: "checkout-store.ts wizard state, checkout shell/layout, Steps 1-2"
provides:
  - "Step 3 Pagamento (/checkout/pagamento) — payment method + installments + coupon apply/remove (CHK-03, COUP-02)"
  - "Step 4 Revisão (/checkout/revisao) — order review + single-tap submit calling createOrder, including inline synchronous card-decline handling (CHK-04)"
  - "submitOrderAction — thin Server Action wrapping createOrder, attaching real request IP/user-agent"
  - "mockTokenizeCard — client-side card tokenization simulation with a documented test-decline convention"
affects: ["04-06 (thank-you page /checkout/obrigado/[orderId] is the successful-submit destination; webhook route should keep persisting status via the shared mapNormalizedToDbStatus export)"]

tech-stack:
  added: ["radio-group (shadcn Base UI primitive, src/components/ui/radio-group.tsx)"]
  patterns:
    - "Card tokenization boundary: raw card number/CVV/expiry never leave the browser — mockTokenizeCard runs client-side, only the resulting token (checkout-store.cardToken) crosses into a Server Action"
    - "A synchronously-declined card is a successful CreateOrderResult (ok: true) with a CardCharge whose status is 'rejected' — detected via the 'installments' in payment type-narrowing, not a separate error branch"
    - "'use server' files must export only async functions across the client boundary — plain server helper modules that are never called directly from a client component should use 'server-only', not 'use server'"

key-files:
  created:
    - src/components/ui/radio-group.tsx
    - src/lib/mock-tokenize.ts
    - src/server/payments/installments-action.ts
    - src/server/coupons/validate-coupon-action.ts
    - src/components/checkout/pagamento-form.tsx
    - src/app/(storefront)/checkout/pagamento/page.tsx
    - src/components/checkout/revisao-form.tsx
    - src/app/(storefront)/checkout/revisao/page.tsx
    - src/server/orders/submit-order-action.ts
  modified:
    - src/store/checkout-store.ts
    - src/server/orders/create-order.ts

key-decisions:
  - "checkout-store.ts extended with an additive cardToken field (plan 04-04's store shape otherwise unchanged) since the wizard needs to carry the tokenized card credential from Step 3 to Step 4 without re-collecting it"
  - "create-order.ts's 'use server' directive replaced with 'server-only' — Next.js requires every top-level export of a 'use server' file to be an async function once that file is reachable from a client-imported chain; create-order.ts exports a synchronous mapNormalizedToDbStatus helper and is only ever called from other server code (submit-order-action.ts, tests), so it was never a real Server Action entry point and doesn't need the directive"
  - "Installment/card-detail fields on pagamento-form.tsx use plain useState rather than react-hook-form/zod, since the mock tokenization boundary only needs non-empty-field validation before producing a token; RHF+Zod remained the pattern for Steps 1-2's structured address/identity fields"

patterns-established:
  - "Pattern: a Server Action file ('use server') that only needs to expose one callable entry point should not re-export or co-locate synchronous helper functions in the same file if that file is imported from client-reachable code — split synchronous helpers into a 'server-only' sibling module instead"

requirements-completed: [CHK-03, CHK-04, COUP-02]

# Metrics
duration: 13min
completed: 2026-07-25
---

# Phase 04 Plan 05: Step 3 Pagamento + Step 4 Revisão Summary

**Payment method selection (Pix/card) with PaymentProvider-driven installment options and coupon apply/remove, plus a final order-review step whose single-tap submit calls the real `createOrder` transaction and handles every result variant inline — including a synchronously-declined card, which renders the exact UI-SPEC decline copy with both a retry-same-method and a switch-to-Pix action, never a dead end.**

## Performance

- **Duration:** ~13 min
- **Completed:** 2026-07-25
- **Tasks:** 3/3 completed
- **Files modified:** 11 (9 created, 2 modified)

## Accomplishments

- `radio-group.tsx` generated via `npx shadcn add radio-group` (first-party, no vetting gate) — Base UI `RadioGroup`/`RadioGroupItem` pair, used for both payment-method and installment-count selection.
- `mockTokenizeCard` (`src/lib/mock-tokenize.ts`) simulates a gateway's client-side tokenization SDK: raw card data never crosses into a Server Action, only a token does; cards ending in `"0002"` produce a token containing `"decline"`, exercising `MockAdapter.createCardCharge`'s synchronous-decline path end-to-end.
- `getInstallmentOptionsAction` / `validateCouponAction` — thin `"use server"` wrappers so client components can call the `server-only`-guarded `getPaymentProvider()`/`validateCoupon()` without importing them directly.
- `pagamento-form.tsx` (Step 3, CHK-03/COUP-02): Pix/Cartão radio selection with exact UI-SPEC subcopy; card fields (styled as one cohesive group) reveal an installment `RadioGroup` rendering `n x de {valor} sem/com juros — total {valor}` from `getInstallmentOptionsAction`'s live result, never hardcoded; coupon apply/remove writes to `checkout-store.coupon` with the exact success/failure copy.
- `revisao-form.tsx` (Step 4, CHK-04): read-only line items, totals block (Subtotal/Frete/Desconto/Total, Total in Display typography), single explicit "Pagar com Pix"/"Pagar R$X" submit disabled while in-flight. Branches on every `CreateOrderResult` variant:
  - Synchronous card decline (`ok: true`, `CardCharge` narrowed via `"installments" in payment`, `status === "rejected"`): renders the exact UI-SPEC copy **"Pagamento recusado. Verifique os dados do cartão ou tente outra forma de pagamento."** with both **"Tentar novamente"** (back to `/checkout/pagamento`) and **"Pagar com Pix"** (immediate re-submit as Pix) visible simultaneously; cart is never cleared.
  - Success (Pix or approved/pending card): clears the cart, sets `checkoutStore.orderId`, navigates to `/checkout/obrigado/{orderId}` (plan 04-06's route).
  - `stock_conflict`: per-item UI-SPEC-exact banner + "Atualizar carrinho" action.
  - `coupon_invalid`: inline error + clears the stale coupon, "Voltar" link back to Step 3.
  - Any other `ok: false`: generic UI-SPEC fallback copy, submit re-enabled.
- `submit-order-action.ts`: thin `"use server"` wrapper reading `x-forwarded-for`/`user-agent` from real request headers (never client-submitted) before calling `createOrder`, satisfying T-04-11.

## Task Commits

1. **Task 1: radio-group primitive + mock tokenization + installments/coupon Server Action wrappers** - `a951d6f` (feat)
2. **Task 2: Step 3 — Pagamento** - `b1a9bfa` (feat)
3. **Task 3: Step 4 — Revisão + submit-order-action + create-order.ts fix** - `44adb5c` (feat)

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified

- `src/components/ui/radio-group.tsx` - shadcn-generated Base UI radio group primitive
- `src/lib/mock-tokenize.ts` - `mockTokenizeCard(cardNumber, cvv, expiry)`, client-safe, test-decline convention
- `src/server/payments/installments-action.ts` - `getInstallmentOptionsAction(amountCents)`
- `src/server/coupons/validate-coupon-action.ts` - `validateCouponAction(code, subtotalCents)`
- `src/components/checkout/pagamento-form.tsx` - Step 3 form
- `src/app/(storefront)/checkout/pagamento/page.tsx` - Step 3 route wrapper
- `src/components/checkout/revisao-form.tsx` - Step 4 form
- `src/app/(storefront)/checkout/revisao/page.tsx` - Step 4 route wrapper
- `src/server/orders/submit-order-action.ts` - `submitOrderAction(input)`
- `src/store/checkout-store.ts` - added `cardToken`/`setCardToken` (additive)
- `src/server/orders/create-order.ts` - `"use server"` → `"server-only"` (build fix, see Deviations)

## Decisions Made

- See `key-decisions` in frontmatter for the `cardToken` store extension, the `create-order.ts` directive fix, and the plain-`useState` choice for card-detail fields.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `create-order.ts`'s `"use server"` directive broke the production build once it became client-reachable**
- **Found during:** Task 3, first `npx next build` after adding `submit-order-action.ts`
- **Issue:** `create-order.ts` (plan 04-03) was written with a top-level `"use server"` directive and exports both the async `createOrder` and a synchronous helper, `mapNormalizedToDbStatus`. This built fine in plan 04-03 because nothing client-reachable imported it yet. Once `submit-order-action.ts` (itself `"use server"`, imported by the client component `revisao-form.tsx`) imported `create-order.ts`, Turbopack enforced Next.js's rule that every top-level export of a `"use server"` file reachable from the client bundle must be an async function — `mapNormalizedToDbStatus` isn't, and the build failed with `Server Actions must be async functions`.
- **Fix:** Replaced `create-order.ts`'s `"use server"` directive with `import "server-only"`. `createOrder` was never actually invoked directly from a client component (only from `submit-order-action.ts` and tests), so it was never a real Server Action entry point and doesn't need the directive — `server-only` is the correct guard for a module that must stay off the client bundle without exposing every export as an RPC-callable action.
- **Files modified:** `src/server/orders/create-order.ts` (one-line directive swap, no logic changes)
- **Verification:** `npx next build` succeeds (`/checkout/revisao` compiles); `npx vitest run` — 48/48 tests pass, including all 9 `create-order.test.ts` cases (directive change has no effect on Vitest's module resolution); `npx tsc --noEmit` clean.
- **Committed in:** `44adb5c` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** No behavior change — `createOrder`'s signature, return shape, and transaction logic are untouched. `mapNormalizedToDbStatus` is still exported from `create-order.ts` exactly as plan 04-03's SUMMARY documented, so plan 04-06's webhook handler can still import it from the same location without rework.

## Issues Encountered

None beyond the build-fix documented above.

## User Setup Required

None — no external service configuration required. The mock `PaymentProvider` from plan 04-01 is used throughout.

## Next Phase Readiness

- The four-step checkout wizard (identificação → entrega → pagamento → revisão) is fully navigable end-to-end and calls the real `createOrder` transaction exactly once per confirm tap.
- Successful (approved/pending) submission routes to `/checkout/obrigado/{orderId}`, which plan 04-06 must build next.
- `create-order.ts`'s `mapNormalizedToDbStatus` export is unchanged in location/shape — plan 04-06's webhook handler should still import it from `src/server/orders/create-order.ts` per plan 04-03's original guidance.
- No blockers for 04-06.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 9 created files plus this SUMMARY.md verified present on disk; all 3 task commits (a951d6f, b1a9bfa, 44adb5c) found in git log.
