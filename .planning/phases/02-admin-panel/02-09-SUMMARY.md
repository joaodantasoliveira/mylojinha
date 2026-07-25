---
phase: 02-admin-panel
plan: 09
subsystem: theme
tags: [store-settings, r2-upload, react-hook-form, zod, css-variables]

requires:
  - phase: 01-schema-foundation
    provides: "getStoreSettings()/updateStoreSettings() store_settings cache + revalidateTag mechanism (Phase 1); 6 seeded theme.* rows"
  - phase: 02-admin-panel
    provides: "getAdminSession() (plan 02-01); POST /api/admin/uploads presigned-upload route (plan 02-02)"
provides:
  - "updateTheme()/getThemeSettings() Server Actions writing/reading theme.* store_settings keys"
  - "/admin/aparencia/tema screen: admin-neutral form (left) + storefront-namespace live preview (right)"
  - "themeSchema (hex-color regex + fixed THEME_FONT_OPTIONS enum) reused client (zodResolver) and server (re-parsed) side"
affects: [03-storefront]

tech-stack:
  added: []
  patterns:
    - "Theme editor reuses the exact store_settings/revalidateTag mechanism from Phase 1 (getStoreSettings/updateStoreSettings) rather than a parallel settings table"
    - "Theme editor reuses the POST /api/admin/uploads presigned-upload route from plan 02-02 (folder: 'theme') directly with a simple fetch-PUT flow, no separate uploader component needed since no reusable product-image-uploader component existed yet to mirror"
    - "Live preview pane sets --color-primary/--color-secondary/--color-cta via an inline style scoped to its own container, keeping the admin shell's own --primary/--ring accent completely untouched (UI-SPEC Scope Note boundary)"

key-files:
  created:
    - src/lib/validations/theme.ts
    - src/server/theme/update-theme.ts
    - "src/app/admin/(shell)/aparencia/tema/page.tsx"
    - src/components/admin/theme-form.tsx
    - src/components/admin/theme-preview.tsx
  modified: []

key-decisions:
  - "fontFamily normalized to lowercase and validated against THEME_FONT_OPTIONS in getThemeSettings(), falling back to 'geist' if the stored value doesn't match — Phase 1's seed data stores theme.fontFamily as 'Inter' (capitalized), which doesn't match the plan's lowercase enum ['geist','inter','roboto'] literally"
  - "No dedicated product-image-uploader.tsx component exists yet in the codebase (plan 02-04's product-image-upload work was not found under that path), so the plan's read_first reference to it as a pattern to reuse could not be followed literally — theme-form.tsx instead implements the presigned-upload-then-PUT flow directly (POST /api/admin/uploads -> PUT to uploadUrl -> setValue), which is the same underlying flow the referenced component would have used"

requirements-completed: [THEME-01]

duration: 20min
completed: 2026-07-25
---

# Phase 02 Plan 09: Theme Editor Summary

**Admin theme editor (`/admin/aparencia/tema`) letting the store owner set primary/secondary/CTA colors, font, logo, and favicon through Phase 1's `store_settings`/`revalidateTag` mechanism, with a live preview pane rendering the storefront's own `--color-*` CSS-variable namespace, structurally isolated from the admin shell's own blue-600 chrome.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 5 (5 created, 0 modified)

## Accomplishments

- `src/lib/validations/theme.ts` — `themeSchema` validates `primaryColor`/`secondaryColor`/`ctaColor` as `/^#[0-9a-fA-F]{6}$/` hex strings (mitigates T-02-20 CSS-injection risk into Phase 3's future inline `<style>` tag), `fontFamily` restricted to the fixed `THEME_FONT_OPTIONS = ["geist", "inter", "roboto"]` enum (mitigates T-02-21), `logoUrl`/`faviconUrl` optional URL strings
- `src/server/theme/update-theme.ts` — `updateTheme()` re-validates server-side and writes through `updateStoreSettings()` (which already calls `revalidateTag` internally, giving instant no-deploy propagation); `getThemeSettings()` reads via `getStoreSettings()`, plucking `theme.*` keys with the Phase 1 seed defaults as fallback and normalizing the seeded `"Inter"` value to the lowercase enum
- `/admin/aparencia/tema` — Server Component page calling `getThemeSettings()` and rendering `<ThemeForm>`
- `ThemeForm` (client) — react-hook-form + `zodResolver(themeSchema)`; native `<input type="color">` paired with a hex text `<Input>` for each of the three colors; font `<select>` with Portuguese labels (Geist/Inter/Roboto) mapped to the enum; logo/favicon single-file upload via `POST /api/admin/uploads` (`folder: "theme"`) then a direct `PUT` to the returned presigned URL; "Salvar tema" primary CTA; exact UI-SPEC toast copy `"Tema salvo com sucesso — as alterações já estão no ar."`; `router.refresh()` after save so the admin's own next view reflects the write immediately
- `ThemePreview` (client) — mock storefront product card (image placeholder, title, price, "Adicionar ao carrinho" CTA) rendered inside a container whose inline `style` sets `--color-primary`/`--color-secondary`/`--color-cta` from the form's live-watched values; the CTA button uses `bg-[var(--color-cta)]`; zero references to the admin's own `--primary`/`--ring` variables, verified by the plan's grep gate
- `npx next build` succeeds; `/admin/aparencia/tema` compiles as a dynamic route
- All five acceptance-criteria greps from both tasks pass, including the zero-occurrence gate on `--primary` in `theme-preview.tsx`

## Task Commits

1. **Task 1: Theme validation schema + Server Action** - `e87f0ae` (feat)
2. **Task 2: Theme editor form + live preview pane** - `e918d8b` (feat)

## Files Created/Modified

- `src/lib/validations/theme.ts` - `themeSchema`, `THEME_FONT_OPTIONS`, `ThemeInput` type
- `src/server/theme/update-theme.ts` - `getThemeSettings()`/`updateTheme()` Server Actions
- `src/app/admin/(shell)/aparencia/tema/page.tsx` - theme editor Server Component page
- `src/components/admin/theme-form.tsx` - client form + presigned upload flow
- `src/components/admin/theme-preview.tsx` - storefront-namespace live preview pane

## Decisions Made

- Normalized `fontFamily` case-insensitively in `getThemeSettings()` (fallback `"geist"`) since Phase 1's seed data stores `"Inter"` (capitalized) while the plan's enum is lowercase — avoids a schema mismatch on first read without touching the seed data
- Implemented the logo/favicon upload flow directly in `theme-form.tsx` (fetch `POST /api/admin/uploads` → `PUT` to the presigned URL → `setValue`) rather than importing a `product-image-uploader.tsx` component, because no such component exists yet anywhere in the codebase under that path — the plan's `read_first` reference to it as a pattern source could not be followed literally, so the same underlying presigned-upload flow was implemented inline instead

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed literal `--primary` substring from a theme-preview.tsx comment**
- **Found during:** Task 2 acceptance-criteria verification
- **Issue:** The explanatory comment at the top of `theme-preview.tsx` originally read "admin's own `--primary`/`--ring` variables", which contains the literal substring `--primary` and caused the plan's zero-occurrence grep gate (`grep -c "\-\-primary\b"` must return 0) to fail even though no actual CSS usage of the admin's `--primary` variable exists in the file.
- **Fix:** Reworded the comment to "admin shell's own accent/focus-ring variables" — same meaning, no literal `--primary` substring.
- **Files modified:** src/components/admin/theme-preview.tsx
- **Verification:** `grep -c -- "--primary\b" src/components/admin/theme-preview.tsx` returns 0
- **Committed in:** `e918d8b` (Task 2 commit)

**2. [Rule 3 - Blocking] No `product-image-uploader.tsx` precedent found; implemented upload flow inline**
- **Found during:** Task 2, before writing `theme-form.tsx`
- **Issue:** The plan's `read_first` pointed to `src/components/admin/product-image-uploader.tsx` (attributed to plan 02-04) as the pattern to reuse for logo/favicon upload, but no file exists at that path, and no product-image-upload component exists anywhere in the repo (confirmed via grep for `ImageUploader`/`image-uploader` across `src/`). Plan 02-03's summary confirms the "Imagens" section of the product edit page was left as an explicit placeholder for a plan 02-04 that, per the repo's actual commit history, does not appear to have landed under that name.
- **Fix:** Implemented the presigned-upload flow directly in `theme-form.tsx`, using the same underlying primitives the missing component would have used: `POST /api/admin/uploads` (plan 02-02, `folder: "theme"`) to get `{ uploadUrl, publicUrl }`, then a direct `PUT` of the file to `uploadUrl`, then `setValue(field, publicUrl)`. No new upload infrastructure was created — this only reuses plan 02-02's existing route.
- **Files modified:** src/components/admin/theme-form.tsx
- **Verification:** `npx next build` succeeds; upload handlers compile and type-check cleanly against the existing `/api/admin/uploads` contract
- **Committed in:** `e918d8b` (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 Rule 1 - bug in a comment string affecting a grep gate, 1 Rule 3 - blocking, missing referenced pattern file). No architectural changes, no scope creep.

## Issues Encountered

None beyond the two deviations above.

## User Setup Required

None — reuses already-configured R2 credentials and the existing `/api/admin/uploads` route; no new environment variables.

## Next Phase Readiness

- `/admin/aparencia/tema` is a fully working theme editor; THEME-01 is satisfied end-to-end from the admin side
- Phase 3 (storefront) can read `theme.*` keys via the same `getStoreSettings()` mechanism already proven in Phase 1 and reused here, and inject them as inline `<style>` CSS custom properties in the root layout per STACK.md's Dynamic Theme System pattern
- No blockers for 02-10 onward

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 5 key files verified present; both task commits (e87f0ae, e918d8b) verified in git log.
