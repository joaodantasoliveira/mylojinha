---
phase: 04-checkout
plan: 02
subsystem: api
tags: [viacep, shipping, coupons, prisma, vitest, tdd]

# Dependency graph
requires:
  - phase: 02-admin
    provides: ShippingRule and Coupon admin CRUD (schemas, Prisma models, admin Server Actions in src/server/coupons/coupons.ts) whose data shape this plan validates against
provides:
  - lookupCep(cep) — server-side ViaCEP address lookup, 3s timeout, resolves to null on any failure (never throws)
  - calculateShippingCost(cep) — matches an active ShippingRule by CEP range, returns price/ETA/free-shipping threshold or null
  - validateCoupon(code, subtotalCents, client?) — customer-facing coupon validation + discount calculation, accepts an optional transaction client for atomic use inside order creation
affects: [04-03 order-creation transaction, 04-04/04-05 checkout UI entrega and pagamento steps]

# Tech tracking
tech-stack:
  added: ["server-only (real npm package, now installed — previously only resolvable via Next's bundler-level alias)"]
  patterns:
    - "Server-only calculation modules under src/server/storefront and src/server/coupons, unit-tested with vi.mock('@/server/db/prisma') — no real DB/network in tests"
    - "Optional transaction-client parameter (client: Pick<typeof prisma, ...> = prisma) as the mechanism for a read function to be reused inside a Prisma $transaction"
    - "vitest.config.ts aliases the bare 'server-only' import to a no-op stub (src/test/stubs/server-only.ts) so server-only-guarded modules are unit-testable outside Next's build pipeline"

key-files:
  created:
    - src/server/storefront/cep.ts
    - src/server/storefront/shipping-cost.ts
    - src/server/storefront/shipping-cost.test.ts
    - src/server/coupons/validate-coupon.ts
    - src/server/coupons/validate-coupon.test.ts
    - src/test/stubs/server-only.ts
  modified:
    - vitest.config.ts
    - package.json
    - package-lock.json

key-decisions:
  - "Installed the real 'server-only' npm package and aliased it to a no-op stub in vitest.config.ts, since Next's bundler-level resolution of bare 'server-only' imports doesn't apply under plain Vitest/Node module resolution and the real package throws unconditionally outside that special handling — this was a pre-existing gap (18 files already used import \"server-only\") that only surfaced now because this is the first plan to unit-test a server-only-guarded module."
  - "calculateShippingCost queries prisma.shippingRule.findMany({ where: { isActive: true } }) and matches CEP ranges in application code (not in the DB query) so the exact lexicographic range-membership logic matches src/lib/validations/shipping.ts's established pattern verbatim."
  - "validateCoupon's failure checks run in the fixed order: not_found -> inactive -> not_started -> expired -> below_minimum -> max_uses_reached, giving callers a single specific, unambiguous rejection reason per the plan's must_haves truth."

patterns-established:
  - "Pattern: server-side calculation/lookup modules that must never block a caller (ViaCEP, third-party lookups) always resolve to null/a typed failure result rather than throwing — enforced by unit tests covering the failure path explicitly."
  - "Pattern: vi.mock('@/server/db/prisma') with a minimal stub shape ({ modelName: { methodName: vi.fn() } }) is the standard way to unit-test Prisma-backed server modules in this repo, reset via beforeEach(() => mock.mockReset())."

requirements-completed: [COUP-02, SHIP-02]

# Metrics
duration: 26min
completed: 2026-07-25
---

# Phase 04 Plan 02: Shipping Cost & Coupon Validation Summary

**ViaCEP address lookup with 3s timeout and graceful null-fallback, CEP-range shipping cost calculation, and server-side coupon validation (percent/fixed/free_shipping) with an optional transaction-client parameter for atomic order-creation use.**

## Performance

- **Duration:** 26 min
- **Started:** 2026-07-25T06:01:35-03:00 (branch point after 04-01)
- **Completed:** 2026-07-25T06:27:00-03:00
- **Tasks:** 2 (both TDD: RED -> GREEN)
- **Files modified:** 8 (5 created for the plan's stated scope, 3 additional: vitest.config.ts, package.json, package-lock.json for the server-only fix)

## Accomplishments
- `lookupCep` (`src/server/storefront/cep.ts`): calls ViaCEP with a 3s `AbortSignal.timeout`, treats every failure mode (malformed CEP, timeout, network error, non-200, ViaCEP's own `{ erro: true }`) identically as a graceful `null` — checkout can never be blocked by ViaCEP's lack of SLA (Pitfall 8).
- `calculateShippingCost` (`src/server/storefront/shipping-cost.ts`): matches a CEP against active `ShippingRule` ranges using the same zero-padded 8-digit lexicographic comparison already established by the admin's `shippingRuleSchema`; returns `null` for no coverage or malformed input.
- `validateCoupon` (`src/server/coupons/validate-coupon.ts`): validates existence/active/window/minimum-order/max-uses in a fixed order, returns a specific typed rejection reason on failure, and computes percent/fixed(clamped)/free_shipping discounts on success. Accepts an optional `client` param so plan 04-03 can call it with a `tx` client inside the order-creation transaction.
- Fixed a pre-existing repo gap (Rule 3): the `server-only` package wasn't an actual installed dependency (only resolvable via Next's bundler-level alias), which meant no unit test could previously import any of the 18 files using `import "server-only"`. Installed the real package and aliased it to a no-op stub in `vitest.config.ts` for the test environment — this unblocks not just this plan's tests but any future plan's unit tests of server-only-guarded modules.

## Task Commits

Each task followed TDD (RED -> GREEN):

1. **Task 1: ViaCEP lookup + shipping cost calculation**
   - `dd423e5` test(04-02): add failing tests for calculateShippingCost (RED)
   - `bc37f3f` feat(04-02): add ViaCEP lookup and shipping cost calculation (GREEN — includes the server-only fix)
2. **Task 2: Server-side coupon validation + discount calculation**
   - `62ba56f` test(04-02): add failing tests for validateCoupon (RED)
   - `e97e37d` feat(04-02): add server-side coupon validation with discount calculation (GREEN)

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified
- `src/server/storefront/cep.ts` - `lookupCep(cep)`, ViaCEP call with 3s timeout, never throws
- `src/server/storefront/shipping-cost.ts` - `calculateShippingCost(cep)`, active ShippingRule range matching
- `src/server/storefront/shipping-cost.test.ts` - 4 tests (matched, out-of-range, inactive-ignored, malformed CEP)
- `src/server/coupons/validate-coupon.ts` - `validateCoupon(code, subtotalCents, client?)`, typed ok/reason result
- `src/server/coupons/validate-coupon.test.ts` - 9 tests covering all success types and every rejection reason
- `src/test/stubs/server-only.ts` - no-op stub module for the `server-only` package under Vitest
- `vitest.config.ts` - aliases bare `server-only` imports to the stub
- `package.json` / `package-lock.json` - added `server-only` as a real dependency

## Decisions Made
- Installed `server-only` as a real npm dependency and aliased it in `vitest.config.ts` rather than adding a per-test `vi.mock("server-only")` — a config-level fix benefits every future plan's tests of server-only-guarded modules, not just this one.
- Kept CEP-range matching logic in application code (`Array.find` over `findMany({ where: { isActive: true } })`) rather than pushing the range comparison into the Prisma query, mirroring the plan's explicit interface guidance and keeping the exact same comparison semantics as the admin validation schema.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Installed missing `server-only` package and aliased it for Vitest**
- **Found during:** Task 1 (writing `cep.ts`/`shipping-cost.ts` with the plan-mandated `import "server-only"`)
- **Issue:** `server-only` was never an actual installed npm dependency in this repo — 18 existing files import it, but it only resolved because Next's webpack/turbopack bundler special-cases the bare `"server-only"` specifier at build time. Running the plan's required unit tests under Vitest failed with `Cannot find package 'server-only'`, and after installing the real package, it failed again because the real package unconditionally throws when `require`d/`import`ed outside that special bundler resolution (`"This module cannot be imported from a Client Component module..."`).
- **Fix:** Ran `npm install server-only` (adds the real, official package as a dependency — the same package Next.js itself expects to exist), then added a Vitest-only alias (`resolve.alias["server-only"]`) pointing at a new no-op stub module (`src/test/stubs/server-only.ts`), so the import is inert under Vitest exactly as it is inert in a real server bundle.
- **Files modified:** `package.json`, `package-lock.json`, `vitest.config.ts`, `src/test/stubs/server-only.ts`
- **Verification:** `npx vitest run` — all 8 test files / 39 tests pass repo-wide (no regressions in prior phases' tests); `npx tsc --noEmit` clean.
- **Committed in:** `bc37f3f` (Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary to make the plan's own TDD requirement (unit-testing server-only-guarded modules) actually work; fixes a latent gap that would have blocked every future plan's unit tests of any of the 18 pre-existing server-only files too. No scope creep — no behavior changed outside the test environment.

## Issues Encountered
None beyond the server-only blocking issue documented above.

## User Setup Required
None - no external service configuration required. ViaCEP requires no API key (free, unauthenticated public API).

## Next Phase Readiness
- `calculateShippingCost`, `lookupCep`, and `validateCoupon` are independently unit-tested (13/13 new tests, 39/39 repo-wide) and ready to be called from Server Actions in the checkout UI (plans 04-04/04-05) and from the order-creation transaction (plan 04-03) without modification.
- `validateCoupon`'s optional `client` parameter is the intended seam for plan 04-03 to validate coupons atomically inside its `$transaction`, re-deriving `subtotalCents` server-side before calling it (per threat T-04-04 — never trust a client-submitted subtotal).
- No blockers for 04-03 or the checkout UI plans.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All created files verified present on disk; all 4 task commit hashes verified present in git log.
