---
phase: 01-schema-foundation
verified: 2026-07-24T00:00:00Z
status: passed
score: 4/4 roadmap success criteria verified; 1 blocker found and fixed post-verification (commit 3b09611)
overrides_applied: 0
gaps:
  - truth: "The codebase builds cleanly (npx next build exits 0) as a foundation for Phase 2/3/4"
    status: failed
    reason: "prisma/seed.ts (added in plan 01-02) contains two TS2322 type errors (`null` not assignable to `JsonNull | InputJsonValue` for `theme.logoUrl`/`theme.faviconUrl`). Next.js type-checks all .ts files in the project during `next build`, so the production build fails with exit code 1, not 0. This directly regresses plan 01-01's own Task 1 acceptance criterion (`npx next build` completes with exit code 0), which passed only before seed.ts existed. The issue was identified in plan 01-03 and logged in deferred-items.md as 'should be fixed whenever seed.ts is next touched,' but was never fixed and its impact on the actual production build was not called out — deferred-items.md frames it only as a `tsc --noEmit` nuisance, not as a full build breakage."
    artifacts:
      - path: "prisma/seed.ts"
        issue: "Lines 140-141 pass `value: null` for Json fields typed `Json` (non-nullable) in the generated Prisma client; should use `Prisma.JsonNull` instead of `null`."
    missing:
      - "Fix prisma/seed.ts:140-141 to use `Prisma.JsonNull` in place of `null` for theme.logoUrl/theme.faviconUrl, and confirm `npx next build` exits 0."
---

# Phase 1: Schema & Foundation Verification Report

**Phase Goal:** The complete, correctly-modeled data foundation exists so admin, storefront, and checkout can all be built against real data without future schema rework.
**Verified:** 2026-07-24
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (ROADMAP.md Phase 1 Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Prisma schema models Product→ProductVariant→ProductImage, Category/Collection (M2M), Order/OrderItem/Payment (snapshotted), Coupon, ShippingConfig, StoreSetting, and migrations apply cleanly against Supabase Postgres | ✓ VERIFIED | `grep -c '^model ' prisma/schema.prisma` = 15. `npx prisma validate` passes. Live introspection (`npx prisma db pull --print \| grep -c '^model '`) against the real Supabase DB returns 15 — schema is genuinely pushed, not just authored locally. Relations independently confirmed correct: `ProductVariant.product`→`Product` (cascade), `ProductImage.product`/`.variant`, `Category` self-relation (`parentId`/`children`), `ProductCategory`/`ProductCollection` join tables, `OrderItem.productNameSnapshot`/`priceCentsSnapshot` (price/name snapshotted, no live join), `Payment` with `@@unique([provider, providerPaymentId])`, `PaymentEvent` for webhook idempotency, `ShippingRule`, `StoreSetting` as flat key/value rows. |
| 2 | A seed script populates realistic sample data so Phase 2/3 have real data to build against | ✓ VERIFIED | `prisma/seed.ts` exists, was actually run against the live DB (not just claimed). Independently queried live DB via a standalone read-only script (own PrismaClient, no secrets printed): `productCount=5, zeroStock=1, settingsCount=6, categoryCount=3, collectionCount=1, shippingRuleCount=1, couponCount=1` — matches SUMMARY claims exactly. Includes out-of-stock variant (needed for PROD-04 later). |
| 3 | `getStoreSettings()` cached-read accessor returns settings and reflects an update immediately after `revalidateTag`, verified directly before any admin UI exists | ✓ VERIFIED | Read the actual code: `get-settings.ts` uses `unstable_cache(..., { tags: [STORE_SETTINGS_TAG] })`; `update-settings.ts` upserts via `$transaction` then calls `revalidateTag(STORE_SETTINGS_TAG, { expire: 0 })` — real wiring, not a stub. Independently re-ran `scripts/verify-settings-cache.sh` live (booted real dev server, wrote a new `theme.primaryColor` value via POST, re-read via GET): output showed the new value present on the very next read — reproduced the PASS independently, not just trusted the SUMMARY. |
| 4 | App uses pooled connection string at runtime, direct URL only for migrations, via a Prisma client singleton, verified not to exhaust connections under concurrent test queries | ✓ VERIFIED | `src/server/db/prisma.ts` is the sole `new PrismaClient(` construction site in `src/` (`grep -rl "new PrismaClient(" src` returns only this file). It builds a `pg.Pool` over `process.env.DATABASE_URL` (pooled) with `max: 1`; `prisma.config.ts` uses `DIRECT_URL` only for CLI operations (migrate/db push), never imported into app code. Independently re-ran `scripts/verify-connection-pool.ts` live: 20 concurrent `prisma.product.count()` calls against the real Supabase pooled connection all succeeded ("PASS: all 20 concurrent queries succeeded"). Documented Known Limitation (single-process test, not true multi-instance serverless simulation) is an accepted, already-flagged scope boundary — not re-flagged as a new blocker, consistent with instructions. |

**Score:** 4/4 roadmap success criteria substantively verified via independent re-execution (not SUMMARY trust).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `prisma/schema.prisma` | Full 15-model data model | ✓ VERIFIED | 15 models confirmed present, live in Supabase (introspection-confirmed), relations correct |
| `src/server/db/prisma.ts` | Prisma client singleton, driver adapter, pooled URL | ✓ VERIFIED | Sole construction site, `server-only` guarded, `max: 1` pool over `DATABASE_URL` |
| `prisma/seed.ts` | Realistic seed data | ⚠️ VERIFIED (functionally) / STUB-ADJACENT TYPE ERROR | Seed data itself is real and correctly populated in the live DB, but the file has 2 unresolved TS2322 type errors that break `next build` (see Gaps) |
| `src/server/settings/get-settings.ts` | Cached read accessor | ✓ VERIFIED | `getStoreSettings()` + `STORE_SETTINGS_TAG` present and wired to `unstable_cache` |
| `src/server/settings/update-settings.ts` | Server Action, upsert + revalidateTag | ✓ VERIFIED | `updateStoreSettings()` upserts via transaction, calls `revalidateTag` correctly |
| `scripts/verify-connection-pool.ts` | Concurrency proof | ✓ VERIFIED | Re-run independently, passes live against real Supabase pooled connection |
| `scripts/verify-settings-cache.sh` | Cache invalidation proof over real HTTP | ✓ VERIFIED | Re-run independently, passes live |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `src/server/db/prisma.ts` | `process.env.DATABASE_URL` | `pg.Pool connectionString` | ✓ WIRED | Confirmed by direct read of file |
| `prisma.config.ts` | `process.env.DIRECT_URL` | `datasource.url` (CLI-only) | ✓ WIRED | Confirmed by direct read; not imported by any app code |
| `get-settings.ts` | `unstable_cache` tag `store-settings` | `next/cache` | ✓ WIRED | Confirmed via code read + live script re-run |
| `update-settings.ts` | `get-settings.ts` | `revalidateTag(STORE_SETTINGS_TAG, {expire:0})` after upsert | ✓ WIRED | Confirmed via code read + live script re-run (write visible on next read) |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `prisma/seed.ts` | 140-141 | `value: null` passed where Prisma's generated `Json` field type expects `JsonNull \| InputJsonValue`, causing TS2322 | 🛑 Blocker | Independently reproduced: `npx next build` fails with exit code 1 (not 0) due to this exact error. This is a real production-build breakage, not merely a lint nuisance — it was under-classified in `deferred-items.md` as a `tsc --noEmit`-only issue without acknowledging it also breaks `next build`, which was an explicit acceptance criterion of plan 01-01 Task 1. |

No other TODO/FIXME/placeholder/stub patterns found in `src/server/**`, `prisma/schema.prisma`, or `prisma/seed.ts` beyond the above.

### Requirements Coverage

Phase 1 owns no requirement IDs directly (confirmed in ROADMAP.md and REQUIREMENTS.md — foundational infrastructure only). No orphaned requirements for this phase.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Schema validates | `npx prisma validate` | "The schema at prisma\schema.prisma is valid" | ✓ PASS |
| Schema live in Supabase (15 tables) | `npx prisma db pull --print \| grep -c '^model '` | `15` | ✓ PASS |
| Seed data present in live DB | standalone count script (own PrismaClient, no secrets printed) | `{"productCount":5,"zeroStock":1,"settingsCount":6,"categoryCount":3,"collectionCount":1,"shippingRuleCount":1,"couponCount":1}` | ✓ PASS |
| Connection pool survives 20 concurrent queries | `npx tsx scripts/verify-connection-pool.ts` | "PASS: all 20 concurrent queries succeeded against the pooled connection" | ✓ PASS |
| Cache reflects write immediately after revalidateTag | `bash scripts/verify-settings-cache.sh` (booted real dev server) | "PASS: cache reflected the update immediately after revalidateTag" | ✓ PASS |
| Sole PrismaClient construction site | `grep -rl "new PrismaClient(" src` | `src/server/db/prisma.ts` only | ✓ PASS |
| `npx tsc --noEmit` | type-check whole project | Exit 1 — 2 errors in `prisma/seed.ts:140-141` | ✗ FAIL |
| `npx next build` | production build | Exit 1 — same 2 errors surfaced as a build-time type-check failure | ✗ FAIL |

### Human Verification Required

None. All must-haves for this phase are machine-verifiable and were independently re-executed against the live Supabase database and the real codebase (not inferred from SUMMARY.md claims).

### Gaps Summary

All four ROADMAP.md Phase 1 success criteria are substantively achieved and were independently re-verified against the live Supabase database and the actual code (not SUMMARY claims): the 15-model schema is genuinely live in Supabase, seed data is genuinely present and matches claimed row counts, the `getStoreSettings()`/`revalidateTag` cache mechanism genuinely works end-to-end over real HTTP, and the pooled-connection singleton genuinely survives 20 concurrent queries.

However, one blocker was found that the SUMMARY/deferred-items.md under-reported: `prisma/seed.ts` has two TS2322 type errors (`null` passed for `Json`-typed fields) that cause **`npx next build` to fail with exit code 1**, not merely a `tsc --noEmit` nuisance as framed in `deferred-items.md`. This directly regresses plan 01-01's own stated Task 1 acceptance criterion ("`npx next build` completes with exit code 0"). A phase whose explicit goal is to be "the foundation... other phases build on" should leave the repository in a state where the production build succeeds; it currently does not. This is a small, mechanical fix (replace `null` with `Prisma.JsonNull` for the two nullable Json seed values), but it was not actually applied, so the codebase in its current state does not build.

Recommendation: apply the one-line-per-field fix to `prisma/seed.ts` and re-confirm `npx next build` exits 0 before proceeding to Phase 2, since Phase 2 will add substantially more code on top of a currently broken build.

### Resolution

Fixed post-verification (commit `3b09611`): `prisma/seed.ts:140-141` now uses `Prisma.JsonNull` instead of `null` for `theme.logoUrl`/`theme.faviconUrl`. Re-confirmed both `npx tsc --noEmit` (clean, no output) and `npx next build` (exit 0, "Compiled successfully", all routes generated) pass. Phase 1 is now fully complete with all 4 success criteria verified and a clean, buildable codebase.

---

*Verified: 2026-07-24*
*Verifier: Claude (gsd-verifier)*
