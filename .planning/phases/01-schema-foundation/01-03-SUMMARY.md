---
phase: 01-schema-foundation
plan: 03
subsystem: database
tags: [nextjs, prisma, postgres, supabase, caching, unstable_cache, revalidateTag]

# Dependency graph
requires:
  - phase: 01-01
    provides: "Prisma client singleton (src/server/db/prisma.ts), StoreSetting model"
  - phase: 01-02
    provides: "Live Supabase DB with 6 seeded StoreSetting rows (theme.* keys)"
provides:
  - "getStoreSettings() / STORE_SETTINGS_TAG — cached, tagged read accessor for StoreSetting rows"
  - "updateStoreSettings() — Server Action upserting settings and invalidating the cache tag"
  - "Proof (via real HTTP script) that a write through updateStoreSettings() is visible on the very next getStoreSettings() read"
  - "Proof (via concurrency script) that the pooled Prisma singleton survives 20 concurrent queries"
affects: [phase-02-admin, phase-03-storefront]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Standalone one-off scripts that touch the DB outside the Next.js request lifecycle must construct their own PrismaClient + PrismaPg + Pool (and load .env.local via dotenv explicitly) rather than importing src/server/db/prisma.ts, because that module is guarded by `import \"server-only\"` — resolvable only inside Next's own bundler, not under plain tsx/node. (Established by prisma/seed.ts in 01-02; reaffirmed here for scripts/verify-connection-pool.ts.)"
    - "revalidateTag in Next.js 16 requires a second `profile` argument; use `{ expire: 0 }` for callers (webhooks, Route Handlers, dev verification routes) that need the next read to reflect the write immediately, rather than `\"max\"`'s stale-while-revalidate semantics."

key-files:
  created:
    - src/server/settings/get-settings.ts
    - src/server/settings/update-settings.ts
    - src/app/api/dev/settings-test/route.ts
    - scripts/verify-settings-cache.sh
    - scripts/verify-connection-pool.ts
  modified: []

key-decisions:
  - "Used revalidateTag(STORE_SETTINGS_TAG, { expire: 0 }) instead of the plan's single-argument form, matching Next.js 16's documented immediate-expiration pattern for Route Handler/webhook-style callers."
  - "verify-connection-pool.ts builds its own standalone Prisma client (mirroring prisma/seed.ts) instead of importing the app's server-only-guarded singleton, since tsx cannot resolve `server-only` outside Next's bundler."
  - "Replaced the plan's `lsof`-based port-clearing step with `npx kill-port 3000`, run unconditionally before starting the dev server, for cross-platform (Windows/Git Bash has no lsof) compatibility."

patterns-established:
  - "Pattern: getStoreSettings()/updateStoreSettings() is the only sanctioned read/write pair for StoreSetting rows; Phase 2's admin theme editor must call these directly rather than querying prisma.storeSetting.* itself."
  - "Pattern: any dev-only verification route under src/app/api/dev/** must carry an in-file comment marking it temporary and naming the future phase responsible for removing/replacing it."

requirements-completed: []

# Metrics
duration: 8min
completed: 2026-07-24
---

# Phase 01 Plan 03: Store Settings Cache + Connection Pool Verification Summary

**getStoreSettings()/updateStoreSettings() built on next/cache's unstable_cache + revalidateTag, proven over real HTTP (not a bare script) to propagate writes immediately, alongside a 20-concurrent-query proof that the pooled Prisma singleton doesn't exhaust connections.**

## Performance

- **Duration:** ~8 min
- **Started:** 2026-07-24T20:10:00Z (approx, after STATE.md load from prior plan)
- **Completed:** 2026-07-24T20:16:38Z
- **Tasks:** 3/3 completed
- **Files modified:** 5 created (0 modified)

## Accomplishments

- `getStoreSettings()` reads all `StoreSetting` rows through `unstable_cache`, tagged `store-settings` (`STORE_SETTINGS_TAG`)
- `updateStoreSettings()` upserts a map of key/value entries in a single Prisma `$transaction`, then calls `revalidateTag` to invalidate the cache
- A temporary dev-only route (`/api/dev/settings-test`, GET+POST) exercises both functions over real Next.js request/cache runtime — required because `unstable_cache`/`revalidateTag` semantics only apply inside actual request handling, not a bare Node script
- `scripts/verify-settings-cache.sh` boots the real dev server, reads baseline settings, writes a new `theme.primaryColor` value, re-reads, and confirms the new value appears immediately — **PASS**, exit 0
- `scripts/verify-connection-pool.ts` runs 20 concurrent `prisma.product.count()` queries through the pooled (`max: 1`) connection singleton pattern — all 20 succeeded, **PASS**, exit 0

## Task Commits

Each task was committed atomically:

1. **Task 1: Cached settings reader + writer (contracts)** - `8ea3b11` (feat)
2. **Task 2: Dev-only test route exercising the read/write pair over real HTTP** - `b765101` (feat)
3. **Task 3: [BLOCKING] Verify cache invalidation and connection pooling under load** - `abdad77` (test)

**Plan metadata:** (this commit, to follow)

## Files Created/Modified

- `src/server/settings/get-settings.ts` - `getStoreSettings()` + `STORE_SETTINGS_TAG`, cached via `unstable_cache`
- `src/server/settings/update-settings.ts` - `updateStoreSettings()` Server Action, upserts via `$transaction` then `revalidateTag`
- `src/app/api/dev/settings-test/route.ts` - temporary dev-only GET/POST route exercising the pair over HTTP; in-file comment marks it for Phase 2 removal
- `scripts/verify-settings-cache.sh` - boots dev server, proves write-then-read cache propagation over real HTTP, exits 0/"PASS"
- `scripts/verify-connection-pool.ts` - standalone script proving 20 concurrent queries succeed against the pooled connection, exits 0/"PASS"

## Decisions Made

- `revalidateTag(STORE_SETTINGS_TAG, { expire: 0 })` chosen over `"max"` because the verification requirement ("reflects an update immediately") matches Next 16 docs' documented immediate-expiration use case for Route-Handler/webhook-style callers, not the newer stale-while-revalidate default.
- `verify-connection-pool.ts` built its own standalone `PrismaClient` + `PrismaPg` + `Pool` (loading `.env.local` via `dotenv` itself) instead of importing the app's singleton, consistent with the precedent `prisma/seed.ts` set in plan 01-02.
- Used `npx kill-port 3000` instead of `lsof`-based process killing in `verify-settings-cache.sh`, since this environment (Windows/Git Bash) has no `lsof`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking issue] Next.js 16 requires a second `profile` argument to `revalidateTag`**
- **Found during:** Task 1 (`npx tsc --noEmit`)
- **Issue:** The plan's `update-settings.ts` code called `revalidateTag(STORE_SETTINGS_TAG)` with one argument. Next.js 16.2.11 (installed) requires `revalidateTag(tag, profile)` — the single-argument form is deprecated and now a type error, not just a lint warning. This is an upstream Next.js 16 API change (revalidateTag's signature evolved for stale-while-revalidate/cache-profile support), not a plan authoring error.
- **Fix:** Passed `{ expire: 0 }` as the second argument — Next's own docs recommend this exact pattern ("For webhooks or third-party services that need immediate expiration... this pattern is necessary when external systems call your Route Handlers") for callers needing the very next read to reflect the write, which matches this plan's verification requirement exactly.
- **Files modified:** `src/server/settings/update-settings.ts`
- **Verification:** `npx tsc --noEmit` type-checks cleanly for this file; `scripts/verify-settings-cache.sh` confirms the write is visible on the immediate next read
- **Committed in:** `8ea3b11` (Task 1 commit)

**2. [Rule 3 - Blocking issue] `scripts/verify-connection-pool.ts` cannot import `src/server/db/prisma.ts` under plain `tsx`**
- **Found during:** Task 3, first `npx tsx scripts/verify-connection-pool.ts` run
- **Issue:** `src/server/db/prisma.ts` (from plan 01-01) begins with `import "server-only"`. The `server-only` npm package is not installed as a real dependency anywhere in `node_modules` — Next.js resolves it internally within its own bundler (webpack/Turbopack), but plain `tsx`/Node execution outside the Next.js process cannot resolve it at all, producing `Error: Cannot find module 'server-only'`. This is exactly the constraint plan 01-02's `prisma/seed.ts` was designed around (its own summary explicitly documents: "any future one-off DB scripts... should follow prisma/seed.ts's standalone PrismaClient+PrismaPg+Pool construction, not import src/server/db/prisma.ts").
- **Fix:** Rewrote `verify-connection-pool.ts` to construct its own standalone `PrismaClient` + `PrismaPg` + `Pool` instance (mirroring `prisma/seed.ts`), loading `.env.local` explicitly via `dotenv`'s `config({ path: ".env.local" })` (same as `prisma.config.ts` does), since standalone scripts don't get Next.js's automatic `.env.local` loading.
- **Files modified:** `scripts/verify-connection-pool.ts`
- **Verification:** `npx tsx scripts/verify-connection-pool.ts` exits 0, prints "PASS: all 20 concurrent queries succeeded against the pooled connection"
- **Committed in:** `abdad77` (Task 3 commit)

**3. [Rule 3 - Blocking issue] `lsof` unavailable on this Windows/Git Bash environment**
- **Found during:** Task 3, authoring `verify-settings-cache.sh`
- **Issue:** The plan's fallback instruction for a port-3000-in-use failure was `lsof -ti:3000 | xargs -r kill`. This environment has no `lsof` (confirmed via `which lsof` → not found).
- **Fix:** Replaced with `npx --yes kill-port 3000 >/dev/null 2>&1 || true`, run unconditionally at script start (not just as a retry-on-failure fallback) — `kill-port` is a small npm package resolvable via `npx` without an explicit install step, and works cross-platform (Windows/macOS/Linux).
- **Files modified:** `scripts/verify-settings-cache.sh`
- **Verification:** `bash scripts/verify-settings-cache.sh` run twice in a row (to prove port-reuse robustness), both times exited 0 with a final "PASS" line
- **Committed in:** `abdad77` (Task 3 commit)

---

**Total deviations:** 3 auto-fixed, all Rule 3 (blocking issues caused by upstream Next.js 16 API changes and this specific OS/toolchain environment, not by plan authoring errors)
**Impact on plan:** All three fixes were necessary to make the plan's own stated verification commands actually pass. No scope creep — the read/write contract shape (`getStoreSettings`/`updateStoreSettings`/`STORE_SETTINGS_TAG`) is exactly as specified in the plan.

## Known Limitations

**Connection-pool concurrency test scope (flagged during plan review, accepted as-is for Phase 1):** `scripts/verify-connection-pool.ts` proves that 20 concurrent queries issued through **one shared Prisma singleton within a single Node process** all succeed against the pooled (Supavisor, port 6543) connection string. This is a real and useful guarantee — it confirms the `max: 1` pool-per-instance + Supavisor transaction pooling combination doesn't exhaust connections under intra-process concurrency (e.g., multiple `await`ed queries fired in parallel within one request-handling process). It is **not** a test of genuine multi-instance/serverless connection exhaustion, i.e. many separate Vercel function invocations (each with their own `pg.Pool`) hitting Supabase simultaneously. Fully simulating that would require spinning up multiple separate Node processes/serverless-like invocations against the same DB concurrently, which is out of scope for this plan. This narrower guarantee is accepted per plan-checker review; genuine multi-instance load testing (or monitoring Supavisor's connection count under real Vercel traffic) should be revisited if connection-exhaustion symptoms appear once Phase 3/4 introduce real concurrent user traffic.

## Issues Encountered

None beyond the three auto-fixed deviations above. Additionally logged (not fixed, out of scope): pre-existing `prisma/seed.ts` TS2322 errors from plan 01-02 — see `.planning/phases/01-schema-foundation/deferred-items.md`.

## User Setup Required

None - no external service configuration required. Existing `.env.local` Supabase credentials (DATABASE_URL, DIRECT_URL) were used as-is; no new environment variables introduced.

## Next Phase Readiness

Phase 1 (Schema & Foundation) is now complete across all 3 plans:
1. Next.js scaffold + full 15-model Prisma schema + Prisma client singleton (01-01)
2. Schema pushed live to Supabase + seed data (01-02)
3. Cached settings read/write mechanism proven correct via script, plus connection-pool concurrency proof (01-03, this plan)

All 4 ROADMAP.md Phase 1 success criteria have now been exercised:
1. Schema + migrations — 15 tables live in Supabase, confirmed idempotent
2. Seed — 5 products, 3 categories, 1 collection, 6 store settings, 1 shipping rule, 1 coupon, all verified against live DB
3. `getStoreSettings()` cache + `revalidateTag` — proven via `scripts/verify-settings-cache.sh` over real HTTP
4. Pooled connection singleton under concurrent load — proven via `scripts/verify-connection-pool.ts` (see Known Limitations above for the specific scope of this proof)

Ready for Phase 2 (admin panel). Carry-forward items for Phase 2:
- Remove or auth-gate `/api/dev/settings-test` before any production deploy (flagged in this plan's threat model as `accept` disposition, explicitly temporary)
- Phase 2's admin theme editor should call `getStoreSettings()`/`updateStoreSettings()` directly rather than reimplementing settings access
- Pre-existing `prisma/seed.ts` TS2322 type errors (unrelated to this plan) should be fixed whenever that file is next touched — see `deferred-items.md`

No blockers.

---
*Phase: 01-schema-foundation*
*Completed: 2026-07-24*

## Self-Check: PASSED

All 5 created files (`src/server/settings/get-settings.ts`, `src/server/settings/update-settings.ts`, `src/app/api/dev/settings-test/route.ts`, `scripts/verify-settings-cache.sh`, `scripts/verify-connection-pool.ts`) plus this SUMMARY.md confirmed present on disk. All 3 task commits (`8ea3b11`, `b765101`, `abdad77`) confirmed present in `git log`.
