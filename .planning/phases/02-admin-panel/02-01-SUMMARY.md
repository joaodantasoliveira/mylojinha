---
phase: 02-admin-panel
plan: 01
subsystem: auth
tags: [better-auth, prisma, nextjs-middleware, shadcn, admin-shell]

requires:
  - phase: 01-schema-foundation
    provides: Prisma schema, prisma singleton (src/server/db/prisma.ts), store_settings cache mechanism
provides:
  - Better Auth (email/password, single admin, no self sign-up) protecting all /admin/** routes
  - Admin shell layout (fixed sidebar + topbar) rendering all 12 Phase 2 admin nav destinations
  - Session helpers (getAdminSession) and Better Auth Next.js route handler
  - Admin account seed script (scripts/create-admin.ts)
  - Blue-600 admin accent color system in src/app/globals.css (admin-only, separate from storefront --color-* namespace)
  - formatMoneyBRL shared money formatter (src/lib/format.ts)
affects: [02-02, 02-03, 02-04, 02-05, 02-06, 02-07, 02-08, 02-09, 02-10]

tech-stack:
  added: [better-auth@1.x, "@better-auth/cli (dev, npx-only)", shadcn sidebar/dropdown-menu/avatar/separator/sonner/input/skeleton/tooltip/sheet]
  patterns:
    - "Standalone Prisma client for offline scripts (scripts/create-admin.ts, and the transient _tmp-auth-generate.ts used only to run the CLI generator) instead of importing the server-only-guarded src/server/db/prisma.ts singleton — matches prisma/seed.ts precedent from Phase 1"
    - "Edge middleware does cheap cookie-presence check only (better-auth/cookies getSessionCookie); authoritative DB-backed session validation happens server-side in (shell)/layout.tsx via getAdminSession()"
    - "Next.js route groups (shell) vs login separate protected shell chrome from the unprotected login page while both resolve under /admin/*"

key-files:
  created:
    - src/server/auth/auth.ts
    - src/server/auth/session.ts
    - src/app/api/auth/[...all]/route.ts
    - src/lib/auth-client.ts
    - middleware.ts
    - src/app/admin/login/page.tsx
    - src/app/admin/login/layout.tsx
    - src/app/admin/(shell)/layout.tsx
    - src/app/admin/(shell)/page.tsx
    - src/components/admin/sidebar.tsx
    - src/components/admin/topbar.tsx
    - src/lib/format.ts
    - scripts/create-admin.ts
  modified:
    - prisma/schema.prisma
    - src/app/globals.css
    - src/app/api/dev/settings-test/route.ts
    - .env.example
    - package.json

key-decisions:
  - "Better Auth CLI schema generation run against a temporary standalone config (scripts/_tmp-auth-generate.ts, deleted after use) because the real auth.ts imports the server-only-guarded Prisma singleton, which the CLI's plain Node loader cannot resolve"
  - "scripts/create-admin.ts constructs its own betterAuth instance with disableSignUp: false (unlike the real app instance) since it is never exposed over HTTP — it is the one sanctioned offline path to create the single admin account, per the plan's threat model T-02-02"
  - "Sidebar hand-built with literal JSX Link elements per route (not a data-driven map) so every one of the 12 leaf nav hrefs is a plain grep-able string in source, matching the plan's acceptance criteria"

requirements-completed: [AUTH-01, AUTH-02, AUTH-03]

duration: 45min
completed: 2026-07-25
---

# Phase 02 Plan 01: Better Auth + Admin Shell Summary

**Better Auth (email/password, single-admin, sign-up disabled) protecting every /admin/** route via Edge middleware + server-side re-check, with a fixed sidebar/topbar shell (blue-600 accent) exposing all 12 Phase 2 admin nav destinations.**

## Performance

- **Duration:** ~45 min
- **Completed:** 2026-07-25
- **Tasks:** 3/3 completed
- **Files modified:** 22 (13 created, 5 modified across tasks, plus shadcn-generated UI primitives)

## Accomplishments
- Better Auth installed and wired to the existing Prisma singleton via `prismaAdapter`; `disableSignUp: true` enforced so no public route can create a second account
- User/Session/Account/Verification Prisma models (CLI-generated, unmodified) pushed to the live Supabase Postgres database
- Real admin account created in the live DB via `scripts/create-admin.ts` using the user's `.env.local` `ADMIN_EMAIL`/`ADMIN_PASSWORD`
- `middleware.ts` redirects any unauthenticated `/admin/**` request (except `/admin/login`) to `/admin/login`, verified live via `curl -i http://localhost:3000/admin` → `307` → `/admin/login`
- `(shell)/layout.tsx` re-validates the session server-side (defense-in-depth, satisfies threat T-02-01) and renders the sidebar/topbar around all protected pages
- Sidebar exposes all 12 admin leaf routes (Dashboard, Produtos, Categorias, Coleções, Pedidos, Clientes, Cupons, Frete, Tema, Banners, Home, Pixels) — the single source of admin navigation for the rest of Phase 2
- `src/app/api/dev/settings-test/route.ts` gated behind `getAdminSession()`, 404s when unauthenticated (threat T-02-03)
- `npx next build` succeeds cleanly with the new routes

## Task Commits

1. **Task 1: Install Better Auth, extend Prisma schema, generate Prisma client, push to Supabase** - `69dbdd2` (feat)
2. **Task 2: Middleware protection, login page, session helpers, admin account seed script** - `fc839e8` (feat)
3. **Task 3: Admin shell layout, blue-600 accent, money formatter, gate dev route** - `a9032a7` (feat)

## Files Created/Modified
- `src/server/auth/auth.ts` - Better Auth instance (Prisma adapter, email/password, disableSignUp: true)
- `src/server/auth/session.ts` - `getAdminSession()` server-only helper
- `src/app/api/auth/[...all]/route.ts` - Better Auth Next.js route handler
- `src/lib/auth-client.ts` - Better Auth React client
- `middleware.ts` - Edge cookie-presence check redirecting unauthenticated `/admin/**` to login
- `src/app/admin/login/page.tsx` - email/password login form
- `src/app/admin/login/layout.tsx` - unprotected sibling layout for `/admin/login`
- `src/app/admin/(shell)/layout.tsx` - protected shell (sidebar + topbar), server-side session re-check
- `src/app/admin/(shell)/page.tsx` - dashboard placeholder
- `src/components/admin/sidebar.tsx` - fixed 240px nav, all 12 leaf routes, active-state highlighting
- `src/components/admin/topbar.tsx` - page title + user dropdown with sign-out
- `src/lib/format.ts` - `formatMoneyBRL(cents)` shared BRL formatter
- `scripts/create-admin.ts` - offline admin account seed script
- `prisma/schema.prisma` - appended Better Auth's CLI-generated User/Session/Account/Verification models
- `src/app/globals.css` - `--primary`/`--primary-foreground`/`--ring`/`--sidebar-primary`/`--sidebar-primary-foreground` overridden to blue-600 (`#2563eb`/`#ffffff`)
- `src/app/api/dev/settings-test/route.ts` - gated behind `getAdminSession()`
- `.env.example` - documented `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BETTER_AUTH_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`

## Decisions Made
- Used a temporary standalone Better Auth config (deleted after use) to run `@better-auth/cli generate`, since the real `auth.ts` transitively imports the `server-only`-guarded Prisma singleton, unresolvable by the CLI's plain Node/jiti loader
- `scripts/create-admin.ts` builds its own `betterAuth` instance with `disableSignUp: false` (only this offline script — the real app instance keeps `disableSignUp: true`), matching the plan's threat model disposition for T-02-02
- Sidebar written with explicit per-route JSX `<Link href="...">` elements rather than a data-driven array, so acceptance-criteria greps for literal `href="..."` strings pass and the file stays trivially auditable as the single source of nav truth

## Deviations from Plan

None — plan executed as written. One transient network blip on the first `npx prisma db push` attempt (`P1001: Can't reach database server`) resolved on immediate retry with no code change; not a deviation, just infra flakiness.

## Issues Encountered
- First `npx prisma db push` attempt failed with `P1001` (unreachable Supabase host); retried once and it succeeded (`Your database is now in sync`). No further action needed.

## User Setup Required

None — `.env.local` already had working `BETTER_AUTH_SECRET`/`BETTER_AUTH_URL`/`NEXT_PUBLIC_BETTER_AUTH_URL`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` values before this plan ran (per orchestrator context). The real admin account was created in the live database during Task 2 (`npx tsx scripts/create-admin.ts`) using those values.

## Next Phase Readiness
- `/admin` is a working, authenticated landing page with sidebar/topbar; every later Phase 2 plan can render its screens inside `src/app/admin/(shell)/`
- Sidebar already links to all 9 not-yet-built routes (Produtos, Categorias, Coleções, Pedidos, Clientes, Cupons, Frete, Tema, Banners, Home, Pixels) — these will 404 until their respective plans land, which is expected
- No blockers for 02-02 onward

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 13 key files verified present; all 3 task commits (69dbdd2, fc839e8, a9032a7) verified in git log.
