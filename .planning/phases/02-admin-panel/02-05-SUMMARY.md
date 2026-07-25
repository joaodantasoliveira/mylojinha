---
phase: 02-admin-panel
plan: 05
subsystem: catalog
tags: [prisma, zod, react-hook-form, server-actions, categories, collections]

requires:
  - phase: 02-admin-panel
    provides: "Better Auth + admin shell (plan 02-01) — getAdminSession(), sidebar 'Categorias'/'Coleções' nav links"
provides:
  - "Category CRUD Server Actions (createCategory/updateCategory/deleteCategory) with a self-parenting/descendant-cycle guard"
  - "Collection CRUD Server Actions (createCollection/updateCollection/deleteCollection) with transactional ProductCollection join writes"
  - "/admin/categorias list (nested parent/child), /admin/categorias/nova, /admin/categorias/[id] edit"
  - "/admin/colecoes list with product counts, /admin/colecoes/nova, /admin/colecoes/[id] edit"
affects: [02-06, 02-07, 02-08, 02-09, 02-10]

tech-stack:
  added: []
  patterns:
    - "Same shared-Zod-schema pattern as plan 02-03: src/lib/validations/catalog.ts schemas reused by both the client forms (zodResolver) and the Server Actions (re-parsed server-side, threat model T-02-12/T-02-13)"
    - "Delete-then-recreate join-table write pattern (ProductCollection rows on collection update) reused verbatim from plan 02-03's ProductCategory handling"
    - "File-level 'use server' directive per Server Action module (categories.ts, collections.ts), matching the established convention from 02-03"

key-files:
  created:
    - src/lib/validations/catalog.ts
    - src/server/catalog/categories.ts
    - src/server/catalog/collections.ts
    - "src/app/admin/(shell)/categorias/page.tsx"
    - "src/app/admin/(shell)/categorias/nova/page.tsx"
    - "src/app/admin/(shell)/categorias/[id]/page.tsx"
    - "src/app/admin/(shell)/colecoes/page.tsx"
    - "src/app/admin/(shell)/colecoes/nova/page.tsx"
    - "src/app/admin/(shell)/colecoes/[id]/page.tsx"
    - src/components/admin/category-form.tsx
    - src/components/admin/collection-form.tsx
  modified: []

key-decisions:
  - "Added /admin/categorias/nova, /admin/categorias/[id], /admin/colecoes/nova, /admin/colecoes/[id] create/edit page routes beyond the plan's explicit <files> list — mirrors the create/edit page split established by plan 02-03's product CRUD; CategoryForm/CollectionForm call router.push to a real edit URL after create, which requires these routes to exist (Rule 2 - missing critical functionality)"
  - "Category self-parent/descendant-cycle guard implemented as a two-level walk (direct children + grandchildren of the category being edited) rather than a general recursive query — sufficient because Category is a single-level self-relation per schema (children can't have their own children in this data model)"
  - "Category empty-state copy ('Nenhuma categoria criada' / 'Organize seus produtos em categorias e subcategorias.' / 'Criar categoria') is a documented discretionary extrapolation of UI-SPEC's Coleções empty-state pattern, since UI-SPEC defines no Categorias-specific empty state"

requirements-completed: [CAT-01, CAT-02]

duration: 30min
completed: 2026-07-25
---

# Phase 02 Plan 05: Categories & Collections Summary

**Category (with parent/child subcategories) and Collection ("vitrine") CRUD built as Server Actions + shared Zod validation, reusing the create/edit page + form pattern established by plan 02-03's product CRUD, with a self-parenting cycle guard on categories and transactional product-association writes on collections.**

## Performance

- **Duration:** ~30 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 11 (11 created, 0 modified)

## Accomplishments

- `src/lib/validations/catalog.ts` — `categorySchema` (name required, `parentId` optional/nullable) and `collectionSchema` (name required, description optional, `productIds: string[]`)
- `src/server/catalog/categories.ts`: `createCategory`/`updateCategory`/`deleteCategory` Server Actions — slug derivation with collision-avoidance suffix (same pattern as products), and `updateCategory` rejects `parentId === id` or any of the category's own descendants (checked via a direct-children + grandchildren query, sufficient for this schema's single-level self-relation)
- `src/server/catalog/collections.ts`: `createCollection`/`updateCollection`/`deleteCollection` Server Actions — slug derivation, `ProductCollection` join rows written inside a `prisma.$transaction` on create, delete-then-recreate on update (mirrors plan 02-03's `ProductCategory` pattern)
- `/admin/categorias`: nested list showing subcategories indented under their parent, "Nova categoria" CTA, discretionary empty state extrapolated from the Coleções pattern
- `/admin/categorias/nova` and `/admin/categorias/[id]`: create/edit pages rendering `<CategoryForm>`
- `/admin/colecoes`: table (Nome, Produtos count), "Nova coleção" CTA, UI-SPEC-exact empty state
- `/admin/colecoes/nova` and `/admin/colecoes/[id]`: create/edit pages rendering `<CollectionForm>`
- `CategoryForm`: name + parent `<select>` (native, matching the established non-Radix-Select convention from 02-03), UX-side filtering of the category itself and its direct children from the parent options list (server-enforced guard is the real defense), UI-SPEC-exact destructive delete dialog copy
- `CollectionForm`: name, description (`Textarea`), product multi-select checkbox list, UI-SPEC-exact "Criar coleção" primary CTA and "Excluir coleção?" destructive dialog copy
- `npx next build` succeeds; all six new routes (`categorias`, `categorias/nova`, `categorias/[id]`, `colecoes`, `colecoes/nova`, `colecoes/[id]`) compile as dynamic app routes
- `npx tsc --noEmit` exits 0

## Task Commits

1. **Task 1: Category + Collection validation schemas and Server Actions** - `cc3150a` (feat)
2. **Task 2: Category and Collection admin screens** - `ce1ebd4` (feat)

## Files Created/Modified

- `src/lib/validations/catalog.ts` - `categorySchema`/`collectionSchema` shared Zod schemas
- `src/server/catalog/categories.ts` - category CRUD Server Actions with self-parent/descendant guard
- `src/server/catalog/collections.ts` - collection CRUD Server Actions with transactional product-join writes
- `src/app/admin/(shell)/categorias/page.tsx` - nested category list Server Component
- `src/app/admin/(shell)/categorias/nova/page.tsx` - create page
- `src/app/admin/(shell)/categorias/[id]/page.tsx` - edit page
- `src/app/admin/(shell)/colecoes/page.tsx` - collection table Server Component
- `src/app/admin/(shell)/colecoes/nova/page.tsx` - create page
- `src/app/admin/(shell)/colecoes/[id]/page.tsx` - edit page
- `src/components/admin/category-form.tsx` - category create/edit client form + destructive delete dialog
- `src/components/admin/collection-form.tsx` - collection create/edit client form + product multi-select + destructive delete dialog

## Decisions Made

- Added `/admin/categorias/nova`, `/admin/categorias/[id]`, `/admin/colecoes/nova`, `/admin/colecoes/[id]` routes beyond the plan's explicit `<files>` list, mirroring plan 02-03's product create/edit page split — the forms `router.push` to a real URL after saving, so these routes are required for the CRUD flow to function (Rule 2 - missing critical functionality)
- Category self-parent/descendant-cycle guard implemented as a two-level (direct children + grandchildren) query rather than a general recursive walk — matches the schema's actual constraint (Category is a single-level self-relation; a child category has no `children` of its own in this data model, so no deeper recursion is possible)
- Category empty-state copy is a documented discretionary extrapolation of the UI-SPEC's Coleções empty-state pattern (heading/body/CTA shape), since UI-SPEC defines no Categorias-specific empty state — flagged explicitly per the plan's own instruction to do so

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Added create/edit page routes not listed in the plan's `<files>` frontmatter**
- **Found during:** Task 2
- **Issue:** The plan's `files_modified` frontmatter and Task 2's `<files>` tag list only `categorias/page.tsx` and `colecoes/page.tsx`, but the task's own `<action>` text requires a "Nova categoria"/"Nova coleção" CTA and an edit flow, and `CategoryForm`/`CollectionForm` (built per the task's own spec) call `router.push` to a category/collection detail URL after create — without dedicated `nova`/`[id]` routes, those CTAs and post-save redirects would 404.
- **Fix:** Added `categorias/nova/page.tsx`, `categorias/[id]/page.tsx`, `colecoes/nova/page.tsx`, `colecoes/[id]/page.tsx`, following the exact pattern plan 02-03 used for `produtos/novo` and `produtos/[id]`.
- **Files modified:** src/app/admin/(shell)/categorias/nova/page.tsx (new), src/app/admin/(shell)/categorias/[id]/page.tsx (new), src/app/admin/(shell)/colecoes/nova/page.tsx (new), src/app/admin/(shell)/colecoes/[id]/page.tsx (new)
- **Verification:** `npx next build` exits 0; all four routes listed in the build's route table
- **Committed in:** `ce1ebd4` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 2 — missing critical functionality, no architectural change, no scope creep beyond what the task's own form spec required)

## Issues Encountered

None.

## User Setup Required

None — all changes are code-only; no new environment variables or external service setup needed for this plan.

## Next Phase Readiness

- `/admin/categorias` and `/admin/colecoes` are fully working CRUD screens; sidebar links (already present since plan 02-01) now resolve instead of 404ing
- Plan 02-03's `ProductForm` category checkbox list will now show real data once categories exist
- No blockers for 02-06 onward

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 11 key files verified present; both task commits (cc3150a, ce1ebd4) verified in git log.
