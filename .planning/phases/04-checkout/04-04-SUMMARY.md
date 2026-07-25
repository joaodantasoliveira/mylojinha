---
phase: 04-checkout
plan: 04
subsystem: ui
tags: [checkout, zustand, react-hook-form, zod, viacep, nextjs-app-router]

# Dependency graph
requires:
  - phase: 04-checkout
    provides: "lookupCep/calculateShippingCost (04-02) — server-only ViaCEP lookup and CEP-range shipping cost calculation this plan wraps in Server Actions and calls from the entrega step"
provides:
  - "Checkout shell replacing the Phase 3 stub: minimal chrome (logo header, step-progress, trust footer) at src/app/(storefront)/checkout/layout.tsx"
  - "checkout-store.ts — sessionStorage-persisted Zustand wizard state (customer, address, shipping, coupon, paymentMethod, installments, orderId) consumed by steps 1-4"
  - "Step 1 Identificação (/checkout/identificacao) — guest identification form, CHK-01"
  - "Step 2 Entrega (/checkout/entrega) — ViaCEP autofill + calculated shipping cost, CHK-02/SHIP-02"
  - "cep-action.ts — Server Action wrappers (lookupCepAction, getShippingCostAction) crossing the client/server boundary for server-only-guarded lookups"
affects: ["04-05 payment/review steps consume checkout-store's customer/address/shipping/coupon state and continue the wizard from /checkout/pagamento"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Checkout wizard client state persisted to sessionStorage (not localStorage like cart-store) — PII clears on tab close"
    - "Thin '\"use server\"' wrapper files (cep-action.ts) around server-only-guarded lookup modules so client components can call them without importing server-only directly"
    - "Step components self-derive active step from usePathname() rather than being passed a server-computed prop, keeping the parent layout a Server Component"
    - "Never gate a primary CTA on a third-party lookup (ViaCEP) succeeding — only on the form's own RHF/Zod validation"

key-files:
  created:
    - src/lib/validations/checkout.ts
    - src/store/checkout-store.ts
    - src/components/checkout/step-progress.tsx
    - src/app/(storefront)/checkout/layout.tsx
    - src/components/checkout/identificacao-form.tsx
    - src/app/(storefront)/checkout/identificacao/page.tsx
    - src/components/checkout/entrega-form.tsx
    - src/app/(storefront)/checkout/entrega/page.tsx
    - src/server/storefront/cep-action.ts
  modified:
    - src/app/(storefront)/checkout/page.tsx

key-decisions:
  - "checkout-store.ts persists to sessionStorage via zustand/middleware's createJSONStorage, not localStorage — accumulates guest PII (name/email/phone/address), so it should not linger indefinitely like the cart does (threat T-04-10, accepted with this mitigation)."
  - "entrega-form.tsx requires checkout-store.shipping to be set before advancing to /checkout/pagamento — if a customer submits with a manually-typed CEP before the shipping lookup resolves, an inline 'Aguarde o cálculo do frete ou tente novamente.' message is shown instead of silently proceeding with no shipping cost. This is a Claude's-discretion UX guard not explicit in the UI-SPEC text, and does NOT block on ViaCEP address lookup (only on the shipping-cost lookup, which is required data for order totals)."
  - "CEP address lookup (lookupCepAction) and shipping-cost lookup (getShippingCostAction) run in parallel (Promise.all) on the same 500ms-debounced 8-digit CEP trigger, independently rendering success/failure state — ViaCEP failure never suppresses the shipping-cost attempt."

patterns-established:
  - "Pattern: wizard step forms (identificacao-form.tsx, entrega-form.tsx) mirror the admin's react-hook-form + zodResolver structure (coupon-form.tsx) adapted for storefront minimal-JS/mobile-first conventions (sticky bottom CTA, 16px inputs, exact UI-SPEC copy)."

requirements-completed: [CHK-01, CHK-02, SHIP-02]

# Metrics
duration: resumed session (interrupted mid-execution, completed in follow-up)
completed: 2026-07-25
---

# Phase 04 Plan 04: Checkout Shell + Steps 1-2 (Identificação, Entrega) Summary

**Replaced the Phase 3 inert `/checkout` stub with a real 4-step wizard shell (minimal chrome, step-progress indicator, sessionStorage-persisted state) and built Steps 1 (guest identification) and 2 (ViaCEP-autofilled delivery address with calculated shipping cost), with Continuar never blocked by ViaCEP availability.**

## Performance

- **Tasks:** 3/3 completed
- **Files modified:** 10 (9 created, 1 replaced)

## Accomplishments
- `checkout/layout.tsx` replaces the storefront's full Header/Footer with a distraction-free shell (logo-only header, 4-segment step-progress, trust footer with `ShieldCheck` + payment method labels) per UI-SPEC's "no navigation during checkout" requirement.
- `checkout-store.ts` establishes the wizard's full client-state contract (customer/address/shipping/coupon/paymentMethod/installments/orderId) that plan 04-05's payment/review steps will consume without modification.
- `step-progress.tsx` self-derives the active step from `usePathname()`, renders completed steps as tappable `<Link>`s (edit-in-place), and returns `null` entirely on any `/obrigado/` path per the UI-SPEC's thank-you-page exception.
- `/checkout` (the old stub) now runs a client-side redirect: empty cart → `/carrinho`, otherwise → `/checkout/identificacao`.
- Step 1 (`identificacao-form.tsx`): RHF+Zod form with the exact UI-SPEC copy ("Seus dados" / "Não é necessário criar conta.") and correct `autoComplete`/`inputMode` on all three fields; writes to `checkout-store.setCustomer` and advances to Step 2.
- Step 2 (`entrega-form.tsx`): debounced (500ms) 8-digit-CEP trigger runs `lookupCepAction` and `getShippingCostAction` in parallel; ViaCEP success auto-populates rua/bairro/cidade/estado (still editable) with a green "Endereço encontrado" confirmation; ViaCEP failure shows the exact fallback copy and leaves fields manually editable, never blocking Continuar; shipping-cost success renders "Frete: {valor}" or "Frete grátis" (free-shipping threshold check against cart subtotal); no-coverage renders "Não entregamos nesse CEP no momento." with a "Verificar outro CEP" action that refocuses the CEP input.
- `cep-action.ts` provides the two thin `"use server"` wrappers (`lookupCepAction`, `getShippingCostAction`) needed because client components cannot import `server-only`-guarded modules directly.

## Task Commits

1. **Task 1: Checkout validation schemas + wizard state store + step-progress chrome** - `00339af` (feat)
2. **Task 2: Step 1 — Identificação (guest identification form)** - `f0198af` (feat)
3. **Task 3: Step 2 — Entrega (CEP autofill + shipping cost)** - `ce9ce99` (feat)

_Note: this plan's execution was interrupted mid-task by a session restart with all 3 tasks' work already on disk but zero commits made. On resume, the partial work (Task 1's 6 files) was read and verified against the plan and current codebase conventions (Next.js 16 App Router, Zod v4, existing `server-only`/Server Action patterns) before being kept as-is; Task 2 and Task 3 files did not yet exist and were built fresh. All three tasks were then committed atomically per the plan's task structure._

## Files Created/Modified
- `src/lib/validations/checkout.ts` - `identificationSchema`, `addressSchema` (Zod), UI-SPEC-exact error copy
- `src/store/checkout-store.ts` - Zustand wizard state, sessionStorage-persisted
- `src/components/checkout/step-progress.tsx` - 4-segment step indicator, self-derives active step
- `src/app/(storefront)/checkout/layout.tsx` - minimal checkout chrome (header/step-progress/footer)
- `src/app/(storefront)/checkout/page.tsx` - replaces Phase 3 stub, client-side redirect entry point
- `src/server/storefront/cep-action.ts` - Server Action wrappers for `lookupCep`/`calculateShippingCost`
- `src/components/checkout/identificacao-form.tsx` - Step 1 guest identification form
- `src/app/(storefront)/checkout/identificacao/page.tsx` - Step 1 route wrapper
- `src/components/checkout/entrega-form.tsx` - Step 2 CEP autofill + shipping cost form
- `src/app/(storefront)/checkout/entrega/page.tsx` - Step 2 route wrapper

## Decisions Made
- Verified the interrupted session's Task 1 partial work (checkout-store.ts, layout.tsx, step-progress.tsx, page.tsx, checkout.ts, cep-action.ts) against the plan's exact interface/copy/threat-mitigation requirements before reusing it as-is — all six files matched the plan precisely (sessionStorage choice, `usePathname`-driven step derivation, exact `/obrigado/` exception, `"use server"` thin-wrapper pattern) and needed no changes.
- Built Steps 1 and 2 (Task 2/3) from scratch since no partial work existed for them, following the coupon-form.tsx RHF+Zod convention adapted for storefront minimal-JS/mobile conventions.
- See `key-decisions` in frontmatter for the sessionStorage-vs-localStorage and shipping-required-before-advance discretionary choices.

## Deviations from Plan

None - plan executed exactly as written. The two Claude's-discretion UX guards called out explicitly in the plan text itself (sessionStorage persistence, shipping-required-before-advance inline message) were implemented as specified, not treated as deviations.

## Issues Encountered
Prior session was interrupted mid-execution by a session restart, leaving 6 files uncommitted with no commit history for this plan. Resolved by re-verifying the partial work against the plan and current codebase before finishing Tasks 2/3 and committing all three tasks atomically in this session.

## User Setup Required
None - no external service configuration required. ViaCEP requires no API key.

## Next Phase Readiness
- `checkout-store.ts`'s full state shape (customer/address/shipping/coupon/paymentMethod/installments/orderId) is established and ready for plan 04-05 (payment method selection, coupon application, order review, order creation) to consume without modification.
- `/checkout/entrega` navigates to `/checkout/pagamento` on successful submit — plan 04-05 must create this route next.
- `npx tsc --noEmit` and `npx next build` both pass clean with the new checkout route tree (`/checkout`, `/checkout/identificacao`, `/checkout/entrega`) compiling successfully.
- No blockers for 04-05.

---
*Phase: 04-checkout*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 10 created/modified files verified present on disk; all 3 task commit hashes (00339af, f0198af, ce9ce99) verified present in `git log`.
