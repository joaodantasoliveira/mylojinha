---
phase: 02-admin-panel
plan: 07
subsystem: orders-customers
tags: [prisma, zod, react-hook-form, server-actions, shadcn]

requires:
  - phase: 02-admin-panel
    provides: "Better Auth + admin shell (plan 02-01) — getAdminSession(), sidebar Pedidos/Clientes links, formatMoneyBRL"
provides:
  - "Order list/detail screens: items (snapshot fields), customer, shipping address, payment method"
  - "Manual order status update Server Action with advisory forward-transition map and tracking code"
  - "Customer list with order-count link into a filtered order list (?customerId=)"
affects: [04-checkout]

tech-stack:
  added: []
  patterns:
    - "ORDER_STATUS_TRANSITIONS exported as an advisory map only — the admin manual-override Server Action does not hard-block transitions (unlike a future webhook handler), matching the plan's explicit design choice and threat model T-02-16"
    - "Order detail renders exclusively from OrderItem snapshot fields (productNameSnapshot/variantLabelSnapshot/priceCentsSnapshot), never re-joined to live Product/ProductVariant, per ARCHITECTURE.md's snapshot-integrity rule"
    - "?customerId= query param filter on /admin/pedidos, applied in-memory after listOrders(), wired from the customer list's order-count link"

key-files:
  created:
    - src/lib/validations/order.ts
    - src/server/orders/update-order-status.ts
    - src/server/orders/list-orders.ts
    - src/server/customers/list-customers.ts
    - "src/app/admin/(shell)/pedidos/page.tsx"
    - "src/app/admin/(shell)/pedidos/[id]/page.tsx"
    - "src/app/admin/(shell)/clientes/page.tsx"
    - src/components/admin/order-status-form.tsx
  modified: []

key-decisions:
  - "customerId search-param filter added to /admin/pedidos (not just a static count) so the customer list's 'Pedidos' link is a real, working filter rather than a dead/misleading link — Rule 2, missing critical functionality implied by the plan's own suggested option"
  - "ORDER_STATUS_TRANSITIONS is exported but not enforced server-side beyond enum validation, per the plan's explicit instruction distinguishing the manual admin-override path from the future Phase 4 webhook handler"

requirements-completed: [ORDER-01, ORDER-02, ORDER-03, CUST-01]

duration: 25min
completed: 2026-07-25
---

# Phase 02 Plan 07: Orders & Customers Summary

**Order list/detail (items, customer, address, payment method) with a manual status-update + tracking-code Server Action, and a customer list linking into a filtered order view — built against seed/empty data ahead of Phase 4's real checkout flow.**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 8 (8 created)

## Accomplishments

- `src/lib/validations/order.ts` — `orderStatusUpdateSchema` (status enum + optional trackingCode)
- `updateOrderStatus` Server Action: re-validates input server-side, no-op guard when status+trackingCode are unchanged, `revalidatePath` on both the order detail and list routes, exports `ORDER_STATUS_TRANSITIONS` as an advisory (not enforced) forward-transition map per PITFALLS.md Pitfall 1's state-machine shape
- `listOrders`/`getOrderById` and `listCustomers`/`getCustomerOrders` data fetchers with correct Prisma `include` shapes (customer; customer+items+payments; `_count.orders`)
- `/admin/pedidos`: dense order list, colored status pills (amber/blue/neutral/green/red per UI-SPEC color contract), UI-SPEC-exact empty state with no CTA, honors an optional `?customerId=` filter
- `/admin/pedidos/[id]`: 404s via `notFound()` when missing; renders order items strictly from `OrderItem` snapshot fields (never re-joined to live product/variant), customer (registered or guest), shipping address parsed defensively from `Json`, payment method/status (handles zero-payment case), and `<OrderStatusForm>`
- `<OrderStatusForm>`: Portuguese-labeled status select, tracking code input, "Atualizar status" primary CTA; routes `cancelled` selections through the UI-SPEC-exact "Cancelar pedido?" destructive confirmation dialog before submitting, all other transitions submit directly
- `/admin/clientes`: customer list (Nome/E-mail/Telefone/Pedidos), UI-SPEC-exact empty state, order-count cell links to `/admin/pedidos?customerId=...`
- `npx tsc --noEmit` and `npx next build` both succeed cleanly

## Task Commits

1. **Task 1: Order status update Server Action + list/detail/customer data fetchers** - `9b87271` (feat)
2. **Task 2: Order list, order detail, and customer list screens** - `e4b19d4` (feat)

## Files Created/Modified

- `src/lib/validations/order.ts` - `orderStatusUpdateSchema`/`OrderStatusUpdateInput`
- `src/server/orders/update-order-status.ts` - `updateOrderStatus` Server Action + `ORDER_STATUS_TRANSITIONS`
- `src/server/orders/list-orders.ts` - `listOrders()`, `getOrderById()`
- `src/server/customers/list-customers.ts` - `listCustomers()`, `getCustomerOrders()`
- `src/app/admin/(shell)/pedidos/page.tsx` - order list Server Component, `?customerId=` filter support
- `src/app/admin/(shell)/pedidos/[id]/page.tsx` - order detail Server Component
- `src/app/admin/(shell)/clientes/page.tsx` - customer list Server Component
- `src/components/admin/order-status-form.tsx` - client status-update form with cancel confirmation gate

## Decisions Made

- Extended `/admin/pedidos` to accept an optional `?customerId=` search param and filter `listOrders()` results in-memory — the plan explicitly offered this as one way to satisfy CUST-01's "histórico de pedidos" wording without a dedicated customer-detail page; without it, the customer list's order-count link would point at a non-functional filter, which is a missing-critical-functionality gap (Rule 2) rather than a design choice worth leaving unresolved.
- Kept `ORDER_STATUS_TRANSITIONS` purely advisory (exported, unused for server-side rejection) exactly as the plan instructs, since this Server Action is the manual admin-override path, distinct from the future webhook-driven path in Phase 4.

## Deviations from Plan

None — plan executed as written, with the `?customerId=` filter addition covered above as an in-scope Rule 2 completion of an option the plan itself already proposed (not a new feature outside plan intent).

## Issues Encountered

None.

## User Setup Required

None — code-only changes, no new environment variables or external services.

## Next Phase Readiness

- `/admin/pedidos`, `/admin/pedidos/[id]`, `/admin/clientes` are working screens rendering seed/empty data correctly (0 orders/customers currently exist, since Phase 1 seeded no orders — expected, not a bug)
- Per ARCHITECTURE.md's build-order note, these screens are "built" now and will be re-validated against real order/payment/shipping-address shapes once Phase 4 (checkout) creates real orders
- `updateOrderStatus` and its `ORDER_STATUS_TRANSITIONS` map are ready to be referenced by Phase 4's future webhook handler design (which will need its own, stricter enforcement)
- No blockers for 02-08 onward

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 8 key files verified present; both task commits (9b87271, e4b19d4) verified in git log.
