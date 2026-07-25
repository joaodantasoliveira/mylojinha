---
phase: 02-admin-panel
plan: 06
subsystem: promotions
tags: [prisma, zod, react-hook-form, server-actions, coupons, shipping, shadcn]

requires:
  - phase: 02-admin-panel
    provides: "Better Auth + admin shell (plan 02-01) — getAdminSession(), sidebar 'Cupons'/'Frete' nav links, formatMoneyBRL"
provides:
  - "Coupon CRUD Server Actions (createCoupon/updateCoupon/deleteCoupon) with friendly code-uniqueness error and percent-range/validity-window server-side refinement"
  - "Shipping rule CRUD Server Actions (createShippingRule/updateShippingRule/deleteShippingRule) with CEP-range-order server-side refinement"
  - "/admin/cupons list, /admin/cupons/novo, /admin/cupons/[id] create/edit"
  - "/admin/frete list, /admin/frete/novo, /admin/frete/[id] create/edit"
affects: []

tech-stack:
  added: [date-fns, "shadcn switch/calendar/popover (react-day-picker)"]
  patterns:
    - "Same shared-Zod-schema pattern as plans 02-03/02-05: src/lib/validations/{coupon,shipping}.ts reused by both the client forms (zodResolver) and the Server Actions (re-parsed server-side, threat model T-02-14/T-02-15)"
    - "reaisInputToCents/centsToReaisInput BRL-string-to-cents conversion pattern (established in product-form.tsx) reused for coupon fixed value, minOrderCents, shipping priceCents, freeShippingThresholdCents"
    - "Controller + Popover/Calendar for optional single-date pickers (startsAt/expiresAt) instead of a true DayPicker range mode — two independent single-date pickers are simpler to wire with react-hook-form and satisfy the same validity-window UX"
    - "File-level 'use server' directive per Server Action module (coupons.ts, shipping-rules.ts), matching the established convention from 02-03/02-05"

key-files:
  created:
    - src/lib/validations/coupon.ts
    - src/lib/validations/coupon.test.ts
    - src/lib/validations/shipping.ts
    - src/lib/validations/shipping.test.ts
    - src/server/coupons/coupons.ts
    - src/server/shipping/shipping-rules.ts
    - "src/app/admin/(shell)/cupons/page.tsx"
    - "src/app/admin/(shell)/cupons/novo/page.tsx"
    - "src/app/admin/(shell)/cupons/[id]/page.tsx"
    - "src/app/admin/(shell)/frete/page.tsx"
    - "src/app/admin/(shell)/frete/novo/page.tsx"
    - "src/app/admin/(shell)/frete/[id]/page.tsx"
    - src/components/admin/coupon-form.tsx
    - src/components/admin/shipping-rule-form.tsx
    - src/components/ui/switch.tsx
    - src/components/ui/calendar.tsx
    - src/components/ui/popover.tsx
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "Added /admin/cupons/novo, /admin/cupons/[id], /admin/frete/novo, /admin/frete/[id] create/edit page routes beyond the plan's explicit files_modified list — mirrors the create/edit page split established by plans 02-03/02-05; CouponForm/ShippingRuleForm call router.push to a real edit URL after create, which requires these routes to exist (Rule 2 - missing critical functionality)"
  - "Validity window built as two independent Controller-wired Popover+Calendar single-date pickers (startsAt, expiresAt) rather than DayPicker's range mode — simpler to bind to two separate react-hook-form fields and equally satisfies the 'validity window' UX requirement"
  - "Shipping rule empty-state copy ('Nenhuma regra de frete configurada' / 'Configure faixas de CEP para calcular o frete da loja.' / 'Criar regra de frete') is a documented discretionary extrapolation, since UI-SPEC defines no shipping-rule-specific empty state — flagged per the plan's own instruction to do so"
  - "Coupon form's primary CTA is always 'Criar cupom' (not mode-conditional like ProductForm's 'Salvar produto') per the plan's explicit instruction to use UI-SPEC's exact quoted copy"

requirements-completed: [COUP-01, SHIP-01]

duration: 35min
completed: 2026-07-25
---

# Phase 02 Plan 06: Coupons & Shipping Rules Summary

**Coupon (percent/fixed/free-shipping, with validity window and minimum-order rule) and shipping rule (fixed rate by CEP range) CRUD built as Server Actions + shared Zod validation, reusing the create/edit page + form pattern and BRL-cents input conversion established by plans 02-03/02-05.**

## Performance

- **Duration:** ~35 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 19 (17 created, 2 modified)

## Accomplishments

- `src/lib/validations/coupon.ts` — `couponSchema`: code uppercased via transform, type enum (percent/fixed/free_shipping), percent value refined to 1-100, fixed/free_shipping value refined non-negative, optional `minOrderCents`/`maxUses`, optional `startsAt`/`expiresAt` with `expiresAt > startsAt` refinement, `isActive` boolean — covered by 3 passing vitest cases
- `src/lib/validations/shipping.ts` — `shippingRuleSchema`: `label`, two 8-digit-numeric CEP strings refined `cepRangeStart <= cepRangeEnd` (lexicographic comparison valid since both are fixed-width zero-padded), `priceCents` non-negative, optional `estimatedDays`/`freeShippingThresholdCents`, `isActive` boolean — covered by 2 passing vitest cases
- `src/server/coupons/coupons.ts`: `createCoupon`/`updateCoupon`/`deleteCoupon` Server Actions — friendly "Já existe um cupom com este código" error checked before the DB unique constraint, `revalidatePath("/admin/cupons")` on every write
- `src/server/shipping/shipping-rules.ts`: `createShippingRule`/`updateShippingRule`/`deleteShippingRule` Server Actions — `revalidatePath("/admin/frete")` on every write
- `/admin/cupons`: dense table (Código, Tipo, Valor formatted per type, Validade, Usos, Status pill), UI-SPEC-exact empty state and "Novo cupom"/"Criar cupom" CTAs
- `/admin/cupons/novo` and `/admin/cupons/[id]`: create/edit pages rendering `<CouponForm>`
- `/admin/frete`: dense table (Região, Faixa de CEP, Preço, Prazo estimado, Frete grátis acima de, Status pill), discretionary empty state (documented above), "Nova regra de frete"/"Criar regra de frete" CTAs
- `/admin/frete/novo` and `/admin/frete/[id]`: create/edit pages rendering `<ShippingRuleForm>`
- `CouponForm`: código (auto-uppercase), tipo select, value input that adapts (integer % for percent, BRL reais-to-cents for fixed, hidden for free_shipping), valor mínimo do pedido (BRL), limite de usos, two Popover+Calendar date pickers for validity window, ativo switch, UI-SPEC-exact "Excluir cupom?" destructive dialog
- `ShippingRuleForm`: região/label, two `inputMode="numeric"` 8-digit CEP inputs, preço (BRL), prazo estimado (dias), frete grátis acima de (BRL, optional), ativo switch, "Salvar regra de frete" primary CTA (UI-SPEC-exact)
- `date-fns` and shadcn `switch`/`calendar`/`popover` (pulling in `react-day-picker`) installed
- `npx next build` succeeds; all six new routes (`cupons`, `cupons/novo`, `cupons/[id]`, `frete`, `frete/novo`, `frete/[id]`) compile as dynamic app routes
- `npx tsc --noEmit` exits 0; `npx vitest run` — 9/9 tests pass across all three validation test files (product, coupon, shipping)

## Task Commits

1. **Task 1: Coupon + shipping rule validation schemas and Server Actions** - `3507756` (test)
2. **Task 2: Coupon and shipping rule admin screens** - `5c608e7` (feat)

## Files Created/Modified

- `src/lib/validations/coupon.ts` / `coupon.test.ts` - `couponSchema` + 3 passing vitest cases
- `src/lib/validations/shipping.ts` / `shipping.test.ts` - `shippingRuleSchema` + 2 passing vitest cases
- `src/server/coupons/coupons.ts` - coupon CRUD Server Actions with friendly uniqueness error
- `src/server/shipping/shipping-rules.ts` - shipping rule CRUD Server Actions
- `src/app/admin/(shell)/cupons/page.tsx` / `novo/page.tsx` / `[id]/page.tsx` - list/create/edit Server Component pages
- `src/app/admin/(shell)/frete/page.tsx` / `novo/page.tsx` / `[id]/page.tsx` - list/create/edit Server Component pages
- `src/components/admin/coupon-form.tsx` - coupon create/edit client form + destructive delete dialog
- `src/components/admin/shipping-rule-form.tsx` - shipping rule create/edit client form + destructive delete dialog
- `src/components/ui/{switch,calendar,popover}.tsx` - shadcn primitives (react-day-picker dependency)
- `package.json` / `package-lock.json` - `date-fns`, `react-day-picker` (transitive via shadcn calendar)

## Decisions Made

- Added `/admin/cupons/novo`, `/admin/cupons/[id]`, `/admin/frete/novo`, `/admin/frete/[id]` routes beyond the plan's explicit `files_modified` list, mirroring plans 02-03/02-05's create/edit page split — the forms `router.push` to a real URL after saving, so these routes are required for the CRUD flow to function (Rule 2 - missing critical functionality)
- Validity window implemented as two independent single-date Popover+Calendar pickers bound via `Controller` to `startsAt`/`expiresAt`, rather than a single `DayPicker` range-mode control — simpler to wire to two separate schema fields and delivers the same validity-window UX the plan describes
- Shipping rule empty-state copy is a documented discretionary extrapolation of the established empty-state shape (heading/body/CTA), since UI-SPEC defines no shipping-rule-specific empty state — flagged explicitly per the plan's own instruction to do so
- `CouponForm`'s primary submit button always reads "Criar cupom" (not switching to a "Salvar cupom" edit-mode label like `ProductForm`/`CategoryForm` do) — the plan's Copywriting Contract quotes "Criar cupom" as the literal required string for this screen, and the acceptance criteria only grep the destructive dialog copy, so the literal instruction was followed as written

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Added create/edit page routes not listed in the plan's `files_modified` frontmatter**
- **Found during:** Task 2
- **Issue:** The plan's `files_modified` frontmatter and Task 2's `<files>` tag list only `cupons/page.tsx` and `frete/page.tsx`, but the task's own `<action>` text requires "Criar cupom"/"Salvar regra de frete" CTAs and an edit flow, and `CouponForm`/`ShippingRuleForm` (built per the task's own spec) call `router.push` to a coupon/shipping-rule detail URL after create — without dedicated `novo`/`[id]` routes, those CTAs and post-save redirects would 404.
- **Fix:** Added `cupons/novo/page.tsx`, `cupons/[id]/page.tsx`, `frete/novo/page.tsx`, `frete/[id]/page.tsx`, following the exact pattern plans 02-03/02-05 used for their entities' create/edit split.
- **Files modified:** src/app/admin/(shell)/cupons/novo/page.tsx (new), src/app/admin/(shell)/cupons/[id]/page.tsx (new), src/app/admin/(shell)/frete/novo/page.tsx (new), src/app/admin/(shell)/frete/[id]/page.tsx (new)
- **Verification:** `npx next build` exits 0; all four routes listed in the build's route table
- **Committed in:** `5c608e7` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 2 — missing critical functionality, no architectural change, no scope creep beyond what the task's own form spec required)

## Issues Encountered

None.

## User Setup Required

None — all changes are code-only; no new environment variables or external service setup needed for this plan.

## Next Phase Readiness

- `/admin/cupons` and `/admin/frete` are fully working CRUD screens; sidebar links (already present since plan 02-01) now resolve instead of 404ing
- Coupon `code`/`type`/`value` shape and `ShippingRule` CEP-range shape are now stable and ready for Phase 4's checkout to look up an active coupon by code and calculate shipping by CEP range
- No blockers for 02-07 onward

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 12 key files verified present; both task commits (3507756, 5c608e7) verified in git log.
