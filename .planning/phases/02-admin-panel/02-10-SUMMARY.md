---
phase: 02-admin-panel
plan: 10
subsystem: theme
tags: [store-settings, r2-upload, dnd-kit, react-hook-form, zod]

requires:
  - phase: 01-schema-foundation
    provides: "getStoreSettings()/updateStoreSettings() store_settings cache + revalidateTag mechanism"
  - phase: 02-admin-panel
    provides: "getAdminSession() (plan 02-01); POST /api/admin/uploads presigned-upload route (plan 02-02); presigned-upload-then-PUT client pattern (plan 02-09)"
provides:
  - "getBanners()/createBanner()/updateBanner()/deleteBanner() Server Actions writing the home.banners store_settings key"
  - "getHomeLayout()/updateHomeLayout() Server Actions writing the layout.home.sections store_settings key"
  - "/admin/aparencia/banners (+ /novo, /[id]) — banner list/create/edit/delete with image, text, link, scheduling"
  - "/admin/aparencia/home — drag-reorderable home-layout section composer (grid/carousel/destaque/prova_social)"
affects: [03-storefront]

tech-stack:
  added: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"]
  patterns:
    - "Banners and home-layout sections both live as Json-array store_settings values (home.banners, layout.home.sections), not new Prisma models — read-modify-write accepted for single-admin scope, same reasoning as the theme editor's key-value reuse"
    - "Banner image upload reuses the exact presigned-upload-then-PUT flow from theme-form.tsx (POST /api/admin/uploads folder: banners, then PUT to the returned uploadUrl)"
    - "Home-layout composer uses explicit 'Salvar layout da home' save button (not auto-save-on-drag) for consistency with every other form in this phase"

key-files:
  created:
    - src/lib/validations/banner.ts
    - src/lib/validations/home-layout.ts
    - src/server/theme/banners.ts
    - src/server/theme/home-layout.ts
    - "src/app/admin/(shell)/aparencia/banners/page.tsx"
    - "src/app/admin/(shell)/aparencia/banners/novo/page.tsx"
    - "src/app/admin/(shell)/aparencia/banners/[id]/page.tsx"
    - "src/app/admin/(shell)/aparencia/home/page.tsx"
    - src/components/admin/banner-form.tsx
    - src/components/admin/home-layout-editor.tsx
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "Added /admin/aparencia/banners/novo and /admin/aparencia/banners/[id] create/edit routes beyond the plan's explicit file list — mirrors the create/edit page split established by plans 02-05/02-06/02-08; BannerForm needs real routes to save via router.push (Rule 2 - missing critical functionality)"
  - "Banner scheduling implemented as two independent single-date Popover+Calendar pickers (startsAt/endsAt), matching the coupon form's validity-window pattern (plan 02-06) rather than a date-time range picker — no date-time component exists in the repo's shadcn kit, and the UI-SPEC gives no evidence a time-of-day granularity (vs. day granularity) is required for banner scheduling"
  - "Installed @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities (not present in package.json despite being STACK.md-recommended for exactly this reorder use case) — required for the home-layout composer's drag-and-drop reorder; no prior plan had a reorder UI that needed it"

requirements-completed: [THEME-02, THEME-03]

duration: 30min
completed: 2026-07-25
---

# Phase 02 Plan 10: Banner Editor + Home Layout Composer Summary

**Banner editor (image/text/link/schedule, `home.banners` store_settings key) and a drag-reorderable home-layout section composer (`layout.home.sections` key, grid/carousel/destaque/prova social), both writing through the existing `store_settings`/`revalidateTag` mechanism with instant no-deploy propagation — completing all three THEME-* requirements.**

## Performance

- **Duration:** ~30 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 12 (10 created, 2 modified — package.json/package-lock.json for the new @dnd-kit dependency)

## Accomplishments

- `src/lib/validations/banner.ts` — `bannerSchema`: client-generated `id` (crypto.randomUUID, since banners are array items, not DB rows), required `imageUrl` (URL string, mitigates future storefront image-rendering issues), optional `text`, optional `link` validated as a URL string (mitigates T-02-22 `javascript:` URI injection), optional `startsAt`/`endsAt` with an `endsAt > startsAt` refine, integer `sortOrder`
- `src/lib/validations/home-layout.ts` — `homeSectionSchema`/`homeLayoutSchema`: `id`, `type` enum (`grid`/`carousel`/`destaque`/`prova_social`), `sortOrder`, loosely-typed `config` record (exact per-type consumption deferred to Phase 3)
- `src/server/theme/banners.ts` — `getBanners()` reads `home.banners` from `getStoreSettings()` (empty-array fallback); `createBanner()`/`updateBanner()`/`deleteBanner()` each do a validated read-modify-write of the full array through `updateStoreSettings()`, session-gated via `getAdminSession()`
- `src/server/theme/home-layout.ts` — `getHomeLayout()` reads `layout.home.sections`; `updateHomeLayout()` validates and atomically replaces the full section array (the drag-reorder UI always submits the complete order together, so no partial-update race exists)
- `/admin/aparencia/banners` — banner list: thumbnail, texto, agendamento (formatted `pt-BR`), computed status badge (Agendado/Ativo/Expirado based on current date vs. `startsAt`/`endsAt`), empty state, "Novo banner" CTA
- `/admin/aparencia/banners/novo` + `/admin/aparencia/banners/[id]` — create/edit pages rendering `BannerForm`
- `BannerForm` — presigned R2 image upload (`folder: "banners"`), texto, link, two independent date pickers for schedule start/end, "Publicar banner" primary CTA, destructive "Excluir banner?" confirmation dialog (edit mode only)
- `/admin/aparencia/home` + `HomeLayoutEditor` — `@dnd-kit/sortable` drag-reorderable list of section cards (Portuguese labels), "Adicionar seção" type-select + button, per-card remove button, explicit "Salvar layout da home" CTA with the exact no-deploy toast copy `"Layout da home salvo com sucesso — as alterações já estão no ar."`
- `npx tsc --noEmit` and `npx next build` both succeed cleanly; all 6 new/updated routes (`/admin/aparencia/banners`, `/banners/novo`, `/banners/[id]`, `/admin/aparencia/home`) compile as dynamic routes
- All acceptance-criteria greps from both tasks pass (`updateStoreSettings` count ≥4, `home.banners` count ≥2, `layout.home.sections` count ≥2, `Publicar banner` count 1, `@dnd-kit/sortable` count ≥1, no-deploy toast copy count 1)

## Task Commits

1. **Task 1: Banner + home-layout validation schemas and Server Actions** - `c545fc7` (feat)
2. **Task 2: Banner editor and home-layout composer screens** - `8ecae80` (feat)

## Files Created/Modified

- `src/lib/validations/banner.ts` - `bannerSchema`, `BannerInput` type
- `src/lib/validations/home-layout.ts` - `homeSectionSchema`, `homeLayoutSchema`, `HOME_SECTION_TYPES`, types
- `src/server/theme/banners.ts` - `getBanners`/`createBanner`/`updateBanner`/`deleteBanner` Server Actions
- `src/server/theme/home-layout.ts` - `getHomeLayout`/`updateHomeLayout` Server Actions
- `src/app/admin/(shell)/aparencia/banners/page.tsx` - banner list Server Component
- `src/app/admin/(shell)/aparencia/banners/novo/page.tsx` - create banner page
- `src/app/admin/(shell)/aparencia/banners/[id]/page.tsx` - edit banner page (404 via `notFound()` if id not found)
- `src/app/admin/(shell)/aparencia/home/page.tsx` - home layout composer Server Component
- `src/components/admin/banner-form.tsx` - client banner create/edit form
- `src/components/admin/home-layout-editor.tsx` - client drag-reorderable section composer
- `package.json` / `package-lock.json` - added `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`

## Decisions Made

- Added `/admin/aparencia/banners/novo` and `/admin/aparencia/banners/[id]` routes beyond the plan's explicit file list, mirroring the create/edit page split every prior CRUD plan in this phase established (02-05, 02-06, 02-08) — `BannerForm` needs real routes for `router.push()` after save/delete (Rule 2 - missing critical functionality)
- Banner scheduling uses two independent single-date Popover+Calendar pickers rather than a date-time range component, matching the coupon form's `startsAt`/`expiresAt` precedent (plan 02-06) — no date-time picker exists in the repo's shadcn kit and nothing in UI-SPEC calls for hour-level granularity on banner scheduling
- Installed `@dnd-kit/core`/`@dnd-kit/sortable`/`@dnd-kit/utilities` (STACK.md-recommended but not yet installed by any prior plan) since this is the first reorder UI in the admin panel that needs them

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Added banner create/edit routes**
- **Found during:** Task 2
- **Issue:** The plan's file list only specified the banner list page and `BannerForm` component, but the list page's "Novo banner" CTA and each row's edit link need real destination routes, and `BannerForm`'s `router.push()` calls after create/delete need a target to navigate away to.
- **Fix:** Added `src/app/admin/(shell)/aparencia/banners/novo/page.tsx` and `src/app/admin/(shell)/aparencia/banners/[id]/page.tsx`, both thin Server Components fetching `getBanners()` and rendering `BannerForm` in the appropriate mode.
- **Files modified:** src/app/admin/(shell)/aparencia/banners/novo/page.tsx, src/app/admin/(shell)/aparencia/banners/[id]/page.tsx
- **Verification:** `npx next build` lists both routes (`ƒ /admin/aparencia/banners/novo`, `ƒ /admin/aparencia/banners/[id]`) compiling successfully
- **Committed in:** `8ecae80` (Task 2 commit)

**2. [Rule 3 - Blocking] Installed missing @dnd-kit packages**
- **Found during:** Task 2, before writing `home-layout-editor.tsx`
- **Issue:** STACK.md recommends `@dnd-kit/core` + `@dnd-kit/sortable` for exactly this reorder use case, but neither was installed in `package.json` (confirmed via `node_modules` check) — no prior admin plan needed a drag-reorder UI.
- **Fix:** `npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`
- **Files modified:** package.json, package-lock.json
- **Verification:** `npx tsc --noEmit` and `npx next build` both succeed with the new imports
- **Committed in:** `c545fc7` (Task 1 commit, installed ahead of Task 2's usage)

---

**Total deviations:** 2 auto-fixed (1 Rule 2 - missing critical functionality, 1 Rule 3 - blocking). No architectural changes, no scope creep.

## Issues Encountered

None beyond the two deviations above.

## User Setup Required

None — reuses already-configured R2 credentials and the existing `/api/admin/uploads` route; no new environment variables.

## Next Phase Readiness

- `/admin/aparencia/banners` and `/admin/aparencia/home` are fully working; THEME-02 and THEME-03 are satisfied end-to-end from the admin side, completing all three THEME-* requirements (THEME-01 landed in plan 02-09)
- Phase 3 (storefront) can read `home.banners` and `layout.home.sections` via the same `getStoreSettings()` mechanism already proven in Phase 1 — banners rendered from a Server Component query filtered by current date vs. `startsAt`/`endsAt`, home sections rendered by mapping `type` to a component per the composer's four fixed types
- No blockers for Phase 2 completion — this was the last plan (10 of 10) in Phase 2

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 10 key files verified present; both task commits (c545fc7, 8ecae80) verified in git log.
