---
phase: 01-schema-foundation
plan: 02
subsystem: database
tags: [prisma, postgres, supabase, seed]

# Dependency graph
requires:
  - phase: 01-01
    provides: "prisma/schema.prisma (15 models), prisma.config.ts CLI datasource config"
provides:
  - "Live Supabase Postgres database with all 15 tables from prisma/schema.prisma, confirmed idempotent (no drift on second push)"
  - "prisma/seed.ts populating realistic sample data (categories, collection, 5 products w/ variants, images, store settings, shipping rule, coupon) for Phase 2/3 development"
affects: [phase-02-admin, phase-03-storefront, phase-04-checkout]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Seed script (prisma/seed.ts) constructs its own PrismaClient + PrismaPg adapter instance (never imports the app's server-only singleton), since it runs standalone via tsx outside the Next.js process"
    - "Prisma 7's config-based CLI (prisma.config.ts) reads the seed command from `migrations.seed`, not package.json's `prisma.seed` key — the latter is a no-op silently ignored by Prisma 7"

key-files:
  created:
    - prisma/seed.ts
  modified:
    - prisma.config.ts

key-decisions:
  - "Moved the seed command declaration from package.json's `prisma.seed` field (which Prisma 7's CLI does not read) to prisma.config.ts's `migrations.seed` field — required for `npx prisma db seed` to find and run the script at all"

patterns-established:
  - "Pattern: any future one-off DB scripts (seed, backfills, admin CLI tools) that must run outside the Next.js request lifecycle should follow prisma/seed.ts's standalone PrismaClient+PrismaPg+Pool construction, not import src/server/db/prisma.ts"

requirements-completed: []

# Metrics
duration: 15min
completed: 2026-07-24
---

# Phase 01 Plan 02: Schema Push + Seed Data Summary

**Prisma schema pushed live to Supabase Postgres (15 tables, confirmed idempotent), plus a seed script populating 5 products with stock-varied variants, categories, a collection, store settings, a shipping rule, and a coupon — all row counts verified directly against the live database.**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-07-24T19:55:00Z (approx)
- **Completed:** 2026-07-24T20:05:49Z
- **Tasks:** 2/2 completed
- **Files modified:** 1 created (prisma/seed.ts), 1 modified (prisma.config.ts)

## Accomplishments

- Confirmed (via the orchestrator's prior `prisma db push --accept-data-loss` run, output "Your database is now in sync with your Prisma schema. Done in 9.86s") that all 15 models from `prisma/schema.prisma` now exist as live tables in the Supabase Postgres database
- Verified idempotency: a second `npx prisma db push` (this session) reports "The database is already in sync with the Prisma schema" — no drift
- Verified table count directly: `npx prisma db pull --print | grep -c '^model '` → `15`
- Authored and ran `prisma/seed.ts`: 3 categories (Roupas parent, Camisetas child, Calçados sibling), 1 collection ("Ofertas da Semana"), 5 products with 2-3 variants each (12 variants total: 1 zero-stock, 4 low-stock 1-4 units, rest normal), 2 images per product, 6 store settings rows, 1 shipping rule, 1 coupon
- Verified all seed data directly against the live DB via a standalone Prisma count script: `product=5, zeroStock=1, lowStock(1-4)=4, storeSettings=6, categories=3, collections=1, shippingRule=1, coupon=1`

## Task Commits

1. **Task 1: [BLOCKING] Push schema to Supabase Postgres** — no file changes to commit (schema.prisma was already authored/committed in plan 01-01; this task is a pure infra action). Verified in this session: idempotent push + 15-table introspection count. Executed originally by the orchestrator directly (`prisma db push --accept-data-loss`, exit 0).
2. **Task 2: Write and run the seed script** - `caa2483` (feat)

**Plan metadata:** (this commit, to follow)

## Files Created/Modified

- `prisma/seed.ts` - standalone seed script (own PrismaClient + PrismaPg adapter), creates 3 categories, 1 collection, 5 products w/ variants/images, 6 store settings, 1 shipping rule, 1 coupon
- `prisma.config.ts` - added `migrations.seed: "tsx prisma/seed.ts"` so `npx prisma db seed` resolves the seed command

## Decisions Made

- Kept the plan's seed data shape exactly as specified (5 products, stock distribution, 6 settings, 1 rule, 1 coupon) — no scope changes.
- Declared the seed command in `prisma.config.ts` instead of `package.json`'s `prisma.seed` field, since Prisma 7's config-based CLI does not read the latter (see Deviations).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking issue] Prisma 7's CLI does not read `package.json`'s `prisma.seed` field; `npx prisma db seed` reported "No seed command configured"**
- **Found during:** Task 2, first `npx prisma db seed` run
- **Issue:** The plan assumed `package.json`'s `"prisma": { "seed": "tsx prisma/seed.ts" }` field (already present from plan 01-01) was sufficient to configure the seed command. Prisma 7's config-file-based CLI (`prisma.config.ts`, introduced in 7.x) instead expects the seed command under `migrations.seed` inside `prisma.config.ts` — the `package.json` field is silently ignored once a `prisma.config.ts` is present. Running `npx prisma db seed` failed with "⚠️ No seed command configured" and printed the exact expected config shape.
- **Fix:** Added `seed: "tsx prisma/seed.ts"` to the `migrations` block of `prisma.config.ts` (alongside the existing `path: "prisma/migrations"`). Left the pre-existing `package.json` `prisma.seed` field in place (harmless, ignored) rather than removing it, to avoid an unrelated file diff.
- **Files modified:** `prisma.config.ts`
- **Verification:** `npx prisma db seed` then ran successfully, printing "Seeded product: ..." for all 5 products and "Seed complete.", exit 0
- **Committed in:** `caa2483` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 3 — blocking issue caused by Prisma 7's config-based seed command discovery superseding the package.json convention assumed by the plan, not a plan authoring error)
**Impact on plan:** Necessary to make `npx prisma db seed` (the plan's own stated verification command) actually run. No scope creep — seed data shape/content unchanged from the plan.

## Issues Encountered

None beyond the one auto-fixed deviation above.

## User Setup Required

None - no external service configuration required. Existing `.env.local` Supabase credentials (already configured in plan 01-01) were used as-is; no new environment variables introduced.

## Next Phase Readiness

Live Supabase Postgres database now has all 15 tables and realistic seed data (products with varying stock levels including out-of-stock and low-stock cases needed for PROD-04 alert testing, store settings for the theme system, a shipping rule, and a coupon). Phase 2 (admin panel) and Phase 3 (storefront) can now build against real data instead of an empty schema. No blockers.

---
*Phase: 01-schema-foundation*
*Completed: 2026-07-24*

## Self-Check: PASSED

Confirmed `prisma/seed.ts` exists on disk and `prisma.config.ts` contains the `migrations.seed` line. Confirmed commit `caa2483` present in `git log`. Confirmed live DB row counts match all acceptance criteria (product=5, zeroStock variants=1, lowStock variants=4, storeSettings=6, categories=3, collections=1, shippingRule=1, coupon=1) via a standalone verification script run against the same DATABASE_URL used by the app.
