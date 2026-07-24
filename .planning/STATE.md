# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-07-24)

**Core value:** O dono da loja consegue cadastrar produtos e configurar a aparência da loja sem tocar em código, e o cliente consegue completar uma compra do zero até o pagamento (Pix ou cartão) dentro do próprio site, sem fricção.
**Current focus:** Phase 1 - Schema & Foundation

## Current Position

Phase: 1 of 4 (Schema & Foundation)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-07-24 — Roadmap created, 39/39 v1 requirements mapped across 4 phases

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: - min
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**
- Last 5 plans: none yet
- Trend: N/A

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Roadmap: Build order is schema → admin → storefront → checkout, per explicit user request, confirmed sound by architecture research.
- Roadmap: `store_settings` cached-read mechanism (`getStoreSettings()` + `revalidateTag`) is a Phase 1 deliverable, not deferred to the theme editor phase, so no-deploy theming works from the start.
- Roadmap: `PaymentProvider` interface + mock adapter is built as the first plan of Phase 4, before checkout UI, decoupling payment logic from checkout screens per user's explicit deferral of the real gateway choice.
- Pending: Auth framework — Better Auth recommended by research over NextAuth (maintenance mode) or hand-rolled JWT; PROJECT.md constraints already reflect Better Auth, confirm before Phase 2 execution.

### Pending Todos

None yet.

### Blockers/Concerns

- Payment gateway (Mercado Pago/Pagar.me/Asaas) not yet chosen — Phase 4 uses a mock adapter only; real gateway integration (webhook shape, tokenization, installment fees) is v2 (PAY-V2-01) and needs dedicated research once chosen.
- Stock reservation strategy (reserve-on-checkout-start vs decrement-on-payment-confirmed) needs an explicit decision during Phase 1/4 schema and checkout design — flagged by research, not yet resolved.

## Deferred Items

Items acknowledged and carried forward from previous milestone close:

| Category | Item | Status | Deferred At |
|----------|------|--------|-------------|
| *(none)* | | | |

## Session Continuity

Last session: 2026-07-24
Stopped at: ROADMAP.md and STATE.md created; REQUIREMENTS.md traceability updated. Awaiting roadmap approval before planning Phase 1.
Resume file: None
