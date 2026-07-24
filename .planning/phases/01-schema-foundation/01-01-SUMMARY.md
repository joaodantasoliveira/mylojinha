---
phase: 01-schema-foundation
plan: 01
subsystem: database
tags: [nextjs, react, typescript, tailwind, prisma, postgres, supabase]

# Dependency graph
requires: []
provides:
  - "Next.js 16 App Router project skeleton (builds via `next build`)"
  - "Full 15-model Prisma schema (prisma/schema.prisma) covering catalog, categories/collections, customers, orders, payments, coupons, shipping, store settings"
  - "Prisma client singleton (src/server/db/prisma.ts) using @prisma/adapter-pg over pooled DATABASE_URL"
  - "prisma.config.ts CLI datasource config (DIRECT_URL) — required by Prisma 7.9's removal of datasource url/directUrl from schema.prisma"
affects: [01-02-schema-push, phase-02-admin, phase-03-storefront, phase-04-checkout]

# Tech tracking
tech-stack:
  added: [next@16, react@19, react-dom@19, typescript@5.7, tailwindcss@4, "@tailwindcss/postcss", eslint, eslint-config-next, prisma@7, "@prisma/client@7", "@prisma/adapter-pg", pg, tsx, dotenv]
  patterns:
    - "Prisma Client is only ever constructed once, in src/server/db/prisma.ts, using the driver-adapter pattern (@prisma/adapter-pg + pg.Pool) required by Prisma 7"
    - "CLI-side datasource connection info lives in prisma.config.ts (Prisma 7.9+), not in schema.prisma's datasource block — schema.prisma only declares `provider = \"postgresql\"`"
    - "DATABASE_URL (pooled, port 6543) is exclusively for the runtime app; DIRECT_URL (session, port 5432) is exclusively for Prisma CLI (generate/validate/push/migrate)"
    - "postinstall: prisma generate ensures the generated client always exists after a fresh `npm install`"

key-files:
  created:
    - package.json
    - tsconfig.json
    - next.config.ts
    - postcss.config.mjs
    - eslint.config.mjs
    - src/app/layout.tsx
    - src/app/page.tsx
    - src/app/globals.css
    - prisma/schema.prisma
    - prisma.config.ts
    - src/server/db/prisma.ts
  modified:
    - .env.example

key-decisions:
  - "Moved datasource url/directUrl out of schema.prisma into prisma.config.ts because Prisma 7.9 (the version installed by `npm install prisma@7`) hard-errors (P1012) on those properties inside schema.prisma — this is an upstream breaking change within the 7.x line, not a deviation from the plan's intent"
  - "prisma.config.ts loads .env.local explicitly via dotenv, since the Prisma CLI (unlike Next.js) does not auto-load .env.local"
  - "Added postinstall: prisma generate to package.json so `@prisma/client` always has a generated client available after install (Prisma 7 ships no pre-generated client)"

patterns-established:
  - "Pattern: All DB access must import { prisma } from '@/server/db/prisma' — no other file may call `new PrismaClient(...)`"
  - "Pattern: OrderItem snapshots product name/price at time of purchase; never re-join to live Product/ProductVariant for historical order display"
  - "Pattern: StoreSetting is flat key/value rows (not a single blob), enabling partial-update-safe theme/config reads"

requirements-completed: []

# Metrics
duration: 20min
completed: 2026-07-24
---

# Phase 01 Plan 01: Next.js Scaffold + Prisma Schema Foundation Summary

**Next.js 16 App Router project scaffolded from empty repo, plus a complete 15-model Prisma 7 schema (catalog, orders, payments, coupons, shipping, store settings) and a driver-adapter Prisma client singleton — schema validated locally, not yet pushed to Supabase.**

## Performance

- **Duration:** ~20 min
- **Started:** 2026-07-24T19:38:00Z (approx, after STATE.md load)
- **Completed:** 2026-07-24T19:47:37Z
- **Tasks:** 3/3 completed
- **Files modified:** 12 created, 1 modified (.env.example), plus package-lock.json

## Accomplishments

- Next.js 16 + React 19 + TypeScript 5.7 + Tailwind 4 project builds cleanly with `npx next build` (Turbopack)
- Full 15-model Prisma schema authored covering every entity required by ROADMAP.md Phase 1 success criterion 1 (Product/ProductVariant/ProductImage, Category self-relation + Collection many-to-many, Customer, Order/OrderItem, Payment/PaymentEvent, Coupon, ShippingRule, StoreSetting)
- `npx prisma validate` and `npx prisma format --check` both pass
- Prisma client singleton wired with `@prisma/adapter-pg` over the pooled `DATABASE_URL`, `max: 1` connection pool, guarded by `server-only`, and confirmed as the sole `new PrismaClient(` construction site in `src/`

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold Next.js 16 + TypeScript + Tailwind 4 project files** - `f7b5c58` (feat)
2. **Task 2: Author the complete Prisma schema** - `ab61df1` (feat)
3. **Task 3: Prisma client singleton with driver adapter** - `8db0ea8` (feat)

**Plan metadata:** (this commit, to follow)

## Files Created/Modified

- `package.json` - Next.js 16/React 19/Prisma 7 project manifest, `postinstall: prisma generate`
- `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs` - project config
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` - App Router skeleton with Tailwind 4 `@import "tailwindcss"` and theme CSS custom properties
- `prisma/schema.prisma` - full 15-model commerce + settings data model
- `prisma.config.ts` - Prisma 7.9 CLI datasource config (DIRECT_URL), loads `.env.local` via dotenv
- `src/server/db/prisma.ts` - Prisma client singleton (driver adapter, pooled DATABASE_URL)
- `.env.example` - added one-line comments documenting pooled-vs-direct usage for DATABASE_URL/DIRECT_URL

## Decisions Made

- Kept the plan's exact 15-model schema shape verbatim (no model added/removed/renamed).
- Routed CLI-side connection config through `prisma.config.ts` instead of `schema.prisma`'s datasource block, per Prisma 7.9's removal of `url`/`directUrl` support there (see Deviations).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking issue] Prisma 7.9 rejects `url`/`directUrl` inside `schema.prisma`'s datasource block**
- **Found during:** Task 2 (`npx prisma validate`)
- **Issue:** The plan's `schema.prisma` content included `url = env("DATABASE_URL")` and `directUrl = env("DIRECT_URL")` in the `datasource db` block. Prisma CLI 7.9.0 (installed via `prisma@7`) hard-errors with P1012: "The datasource property `url` is no longer supported in schema files... Move connection URLs for Migrate to `prisma.config.ts`". This is an upstream change within the 7.x line (later than what the plan's research anticipated), not a plan authoring error.
- **Fix:** Removed `url`/`directUrl` from `schema.prisma`'s datasource block (left only `provider = "postgresql"`). Created `prisma.config.ts` using `defineConfig({ datasource: { url: env("DIRECT_URL") } })`, loading `.env.local` explicitly via `dotenv` (the Prisma CLI does not auto-load `.env.local` the way Next.js does). `DATABASE_URL` remains exclusively used by the runtime Prisma Client via `@prisma/adapter-pg` in `src/server/db/prisma.ts`, unaffected by this change.
- **Files modified:** `prisma/schema.prisma`, `prisma.config.ts` (new), `package.json` (added `dotenv` devDependency)
- **Verification:** `npx prisma validate` and `npx prisma format --check` both exit 0
- **Committed in:** `ab61df1` (part of Task 2 commit)

**2. [Rule 3 - Blocking issue] `next build` type-check fails: `@prisma/client` has no exported member `PrismaClient` until `prisma generate` runs**
- **Found during:** Task 3 (`npx next build` after adding `src/server/db/prisma.ts`)
- **Issue:** Prisma 7 ships no pre-generated client in `node_modules/@prisma/client` — it must be generated from `schema.prisma` via `npx prisma generate` before any code importing `{ PrismaClient }` will type-check or run. A fresh `npm install` alone left the build broken.
- **Fix:** Ran `npx prisma generate` to produce the client, and added `"postinstall": "prisma generate"` to `package.json` scripts so this happens automatically after every future `npm install` (e.g., in CI or a fresh clone).
- **Files modified:** `package.json`
- **Verification:** `npx next build` exits 0 after the fix
- **Committed in:** `8db0ea8` (part of Task 3 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 3 — blocking issues caused by Prisma 7.9's stricter CLI/config requirements, not by plan errors)
**Impact on plan:** Both fixes were necessary to make the plan's stated verification commands (`npx prisma validate`, `npx next build`) actually pass under the installed Prisma 7.9.0. No scope creep — schema shape and client singleton design are exactly as specified in the plan.

## Issues Encountered

None beyond the two auto-fixed deviations above.

## User Setup Required

None - no external service configuration required. `.env.local` already existed with working, tested Supabase credentials; this plan did not touch its contents.

## Next Phase Readiness

Ready for plan 01-02 (push schema to Supabase via `prisma db push`, using `DIRECT_URL` through `prisma.config.ts`). No blockers. Note for 01-02: since `prisma.config.ts`'s `datasource.url` now points at `DIRECT_URL`, `npx prisma db push` should pick this up automatically without further config changes.

---
*Phase: 01-schema-foundation*
*Completed: 2026-07-24*

## Self-Check: PASSED

All 12 created/modified files confirmed present on disk; all 3 task commits (`f7b5c58`, `ab61df1`, `8db0ea8`) confirmed present in `git log`.
