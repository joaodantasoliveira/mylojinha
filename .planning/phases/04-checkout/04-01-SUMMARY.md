---
phase: 04-checkout
plan: 01
subsystem: payments
tags: [payment-provider, mock-adapter, pix, card-installments, vitest, tdd, server-only]

requires:
  - phase: 01-schema
    provides: "PaymentMethod/PaymentStatus enums and Payment/PaymentEvent models in prisma/schema.prisma"
provides:
  - "PaymentProvider interface (payment-provider.ts) — the gateway-agnostic contract all checkout plans build against"
  - "MockAdapter — fully unit-tested simulation of pending/approved/rejected/expired-observable states for both Pix and card"
  - "getPaymentProvider() factory as the sole sanctioned way to obtain a provider instance"
  - "Dev-only manual trigger route for demoing/testing payment states ahead of the real webhook route (04-06)"
affects: [04-02, 04-03, 04-05, 04-06]

tech-stack:
  added: []
  patterns:
    - "PaymentProvider abstraction: domain-shaped types only, zero gateway-specific field names, adapters own the mapping"
    - "Stateless serverless-safe status derivation: Pix outcome encoded via elapsed-time-since-creation-timestamp embedded in providerPaymentId; card outcome encoded verbatim in providerPaymentId at creation, never re-derived from elapsed time"
    - "provider.name is the only sanctioned way to learn which adapter is active — never a hardcoded gateway-name string literal in checkout code"

key-files:
  created:
    - src/server/payments/payment-provider.ts
    - src/server/payments/mock-adapter.ts
    - src/server/payments/mock-adapter.test.ts
    - src/server/payments/provider-factory.ts
    - src/app/api/dev/mock-payment/[providerPaymentId]/route.ts
  modified: []

key-decisions:
  - "NormalizedPaymentStatus includes 'expired' even though the DB PaymentStatus enum does not; 'expired' must map to 'rejected' at the persistence boundary in later plans (04-03/04-06), while the UI derives expired state independently by comparing PixCharge.expiresAt to now"
  - "Card providerPaymentId encodes its synchronously-decided outcome (mock_card_{approved|rejected}_{epochMs}_{suffix}) so getPaymentStatus reads it back verbatim instead of ever re-deriving status from elapsed time — prevents a declined card from silently flipping to approved once enough time passes"
  - "Installment surcharge stub: 1-3x always interest-free; 4-12x apply a flat 1.99% surcharge per installment beyond the 3rd (documented in code, not financially accurate, real gateway owns the real rate table later)"
  - "Dev-only mock-payment trigger route gated behind admin auth, same disposition pattern as the Phase 1 /api/dev/settings-test route, and only allowed to mutate providerPaymentIds prefixed mock_"

patterns-established:
  - "Adapter classes set `readonly name` as the single place a gateway-name literal is ever defined; all other code reads provider.name"
  - "Dev-only diagnostic/trigger routes under /api/dev/* are gated behind getAdminSession() and documented as pre-production cleanup candidates"

requirements-completed: [CHK-03]

duration: 25min
completed: 2026-07-25
---

# Phase 04 Plan 01: PaymentProvider Interface + MockAdapter Summary

**Gateway-agnostic `PaymentProvider` interface plus a fully unit-tested `MockAdapter` simulating pending/approved/declined/expired-observable Pix and card payment lifecycles via stateless, serverless-safe ID encoding.**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-07-25
- **Tasks:** 2 (Task 2 followed TDD: RED then GREEN)
- **Files modified:** 5 created, 0 modified

## Accomplishments
- `PaymentProvider` interface + 6 domain types (`payment-provider.ts`), verified free of any gateway-specific field names (Mercado Pago/Pagar.me/Asaas)
- `MockAdapter` implementing all 5 interface methods, with the revision-fix property that card outcomes decided at `createCardCharge` time can never later flip based on elapsed time
- `getPaymentProvider()` factory — the only sanctioned way to obtain a provider instance, defaulting to `MockAdapter`
- Dev-only `/api/dev/mock-payment/[providerPaymentId]` route for manually triggering payment state transitions ahead of the real webhook route (lands in plan 04-06)

## Task Commits

1. **Task 1: PaymentProvider interface + domain types** - `6e289ae` (feat)
2. **Task 2 RED: failing MockAdapter test** - `5fdf06f` (test)
3. **Task 2 GREEN: MockAdapter + provider-factory + dev route** - `5578a27` (feat)

**Plan metadata:** (this commit, made after this summary)

## Files Created/Modified
- `src/server/payments/payment-provider.ts` — `PaymentProvider` interface (incl. `readonly name`) + `NormalizedPaymentStatus`, `PixCharge`, `CardCharge`, `InstallmentOption`, `WebhookEvent`, and their input types
- `src/server/payments/mock-adapter.ts` — `MockAdapter` class; Pix charges auto-approve via elapsed-time-since-creation encoded in the ID; card charges resolve synchronously with outcome encoded in the ID and read back verbatim, never re-derived from time
- `src/server/payments/mock-adapter.test.ts` — 9 vitest cases covering Pix pending/approved, card approve/decline, the card-outcome-never-re-derived-from-time regression test, installment no-interest/interest split, and webhook parsing
- `src/server/payments/provider-factory.ts` — `getPaymentProvider()`, `server-only`, defaults to `MockAdapter`
- `src/app/api/dev/mock-payment/[providerPaymentId]/route.ts` — dev-only, admin-auth-gated manual trigger, forwards to `/api/webhooks/mock` (not yet built; returns `{ ok: false }` gracefully until 04-06 ships)

## Decisions Made
- `NormalizedPaymentStatus` carries `"expired"` even though the DB `PaymentStatus` enum doesn't have it — later persistence code (04-03/04-06) must map `expired` → `rejected` at the DB boundary; the UI can independently derive "expired" from `PixCharge.expiresAt` vs `now`, a real client-observable deadline requiring no DB storage. Documented inline per the plan's design note.
- Card `providerPaymentId` format `mock_card_{outcome}_{epochMs}_{suffix}` bakes the decided outcome directly into the ID, and `getPaymentStatus` branches on ID prefix (`mock_pix_` vs `mock_card_`) before doing anything time-based — this is the exact revision-pass fix the plan called out (Issue 2 / T-04-17), and is regression-tested by two dedicated test cases using intentionally very-old (1 hour) timestamps.
- Installment stub: 1x-3x interest-free; 4x-12x flat 1.99%-per-installment-over-3 surcharge, documented as a non-authoritative placeholder in a code comment.
- Dev-only mock-payment trigger route gated behind `getAdminSession()`, matching the existing `/api/dev/settings-test` disposition, and defensively rejects any `providerPaymentId` not prefixed `mock_`.

## Deviations from Plan

None - plan executed exactly as written (including the revision-pass fixes already baked into the plan text).

## Issues Encountered

None. `npx eslint` on the new files failed with a pre-existing, unrelated tooling error (`TypeError: Converting circular structure to JSON` in the repo's flat ESLint config resolving the `react` plugin) — this is a pre-existing repo-wide config issue, not something introduced by this plan, and out of scope per the deviation rules' scope boundary. Logged for awareness; not fixed here.

## User Setup Required

None - no external service configuration required. `PAYMENT_PROVIDER` env var is optional; unset defaults to the mock adapter.

## Next Phase Readiness

- `PaymentProvider`/`MockAdapter`/`getPaymentProvider()` are stable and ready for plan 04-03 (checkout Server Actions) and 04-05 (payment UI) to build against.
- `/api/webhooks/mock` (referenced by the dev trigger route) is intentionally not yet built — lands in plan 04-06, no rework needed here when it ships.
- No blockers.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 5 created files found on disk; all 3 task commits (6e289ae, 5fdf06f, 5578a27) found in git log.
