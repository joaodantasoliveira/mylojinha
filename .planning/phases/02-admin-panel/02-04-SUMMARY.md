---
phase: 02-admin-panel
plan: 04
subsystem: products
tags: [r2-upload, react-easy-crop, dnd-kit, server-actions, product-images]

requires:
  - phase: 02-admin-panel
    provides: "POST /api/admin/uploads presigned-upload route (plan 02-02); Product edit page with 'Imagens' placeholder (plan 02-03); @dnd-kit/core+sortable+utilities already installed (plan 02-10)"
provides:
  - "updateProductImages(productId, images) Server Action — delete-then-recreate ProductImage rows in a transaction, guarantees exactly one isCover:true row"
  - "ProductImageUploader client component — crop (react-easy-crop) → presigned upload to R2 → dnd-kit sortable grid → set-cover/delete → explicit save"
  - "getCroppedImageBlob() canvas-based crop helper (src/lib/crop-image.ts)"
affects: []

tech-stack:
  added: [react-easy-crop]
  patterns:
    - "Reused the exact presigned-upload-then-PUT flow already proven in theme-form.tsx (02-09) and banner-form.tsx (02-10) — POST /api/admin/uploads with { folder, contentType }, then PUT the blob directly to the returned uploadUrl"
    - "Reused @dnd-kit/core + @dnd-kit/sortable (already installed in 02-10) for image drag-reorder instead of introducing a competing library"
    - "next/image with unoptimized prop for R2-hosted image previews, matching banner-form.tsx/theme-preview.tsx precedent (no remotePatterns configured in next.config.ts)"
    - "Images tracked as local client state, uploaded to R2 immediately on crop-confirm (so the underlying object exists before save), but only persisted to ProductImage rows via updateProductImages when the admin clicks 'Enviar imagens' — delete-then-recreate semantics match the StoreSetting read-modify-write pattern, scaled to a low-concurrency admin-only table"

key-files:
  created:
    - src/server/products/update-product-images.ts
    - src/components/admin/product-image-uploader.tsx
    - src/lib/crop-image.ts
  modified:
    - package.json
    - package-lock.json
    - "src/app/admin/(shell)/produtos/[id]/page.tsx"

key-decisions:
  - "Cover-image server-side guarantee: updateProductImages sorts incoming images by sortOrder, keeps only the lowest-sortOrder isCover:true flag if multiple are marked, and defaults the first image to cover if none are marked — matches T-02-11 mitigation from the plan's threat model"
  - "File input accepts multiple files, queues each through a one-at-a-time crop dialog (react-easy-crop, aspect 1:1) before uploading — keeps the crop UX simple and matches the plan's 'basic crop/zoom' scope"

requirements-completed: [PROD-03]

duration: 20min
completed: 2026-07-25
---

# Phase 02 Plan 04: Product Image Upload (Crop) + Drag-Reorder + Cover Photo Summary

**Multi-image product upload wired end-to-end: react-easy-crop crop dialog → presigned R2 upload → @dnd-kit sortable grid reorder → cover-photo selection → updateProductImages Server Action persisting the full ordered ProductImage set, completing PROD-03 and all of Phase 2.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 5 (3 created, 2 modified — excluding package-lock.json)

## Accomplishments

- `src/server/products/update-product-images.ts` — `updateProductImages(productId, images)` Server Action: sorts by `sortOrder`, guarantees exactly one `isCover: true` row (keeps lowest-sortOrder if multiple marked, defaults first if none marked), deletes and recreates all `ProductImage` rows for the product inside a `prisma.$transaction`, calls `revalidatePath`
- `src/lib/crop-image.ts` — `getCroppedImageBlob()`: loads an image from an object URL, draws the react-easy-crop `Area` pixel crop onto a canvas, resolves a `Blob` at the original file's mime type
- `src/components/admin/product-image-uploader.tsx` — client component:
  - Multi-select file input (`accept="image/jpeg,image/png,image/webp"`) queues each selected file through a one-at-a-time crop dialog (`react-easy-crop`, 1:1 aspect, zoom slider)
  - On crop confirm: crops to Blob → `POST /api/admin/uploads` (`folder: "products"`) → `PUT` directly to R2 → adds the resulting public URL to local image state (first image auto-becomes cover)
  - Images render as a `@dnd-kit/sortable` horizontal grid with a visible drag handle (`GripVertical`, appears on hover), reordering updates local `sortOrder`
  - Each image card has a "Definir como capa" star button (`size-11` hit target) and a "Excluir imagem" delete button (destructive red, `size-11`, `aria-label`) — deleting the current cover promotes the new first image to cover
  - "Enviar imagens" primary CTA persists the full local image list via `updateProductImages`, with the `"Imagens salvas com sucesso"` toast on success and the UI-SPEC generic error+retry copy on failure
- `src/app/admin/(shell)/produtos/[id]/page.tsx` — Prisma query extended with `images: { orderBy: { sortOrder: "asc" } }`; the `{/* wired in plan 02-04 */}` placeholder replaced with `<ProductImageUploader productId={product.id} images={product.images} />`
- `npx tsc --noEmit` and `npx next build` both succeed cleanly; `/admin/produtos/[id]` compiles as a dynamic route
- All acceptance-criteria greps pass: `isCover` count 8 in the Server Action, `revalidatePath` present, `@dnd-kit/sortable`/`react-easy-crop` imports present in the uploader, `ProductImageUploader` wired into the edit page, placeholder comment fully removed

## Task Commits

1. **Task 1: Image persistence Server Action** - `418ecef` (feat)
2. **Task 2: Upload + crop + drag-reorder UI, wired into the product edit page** - `637838f` (feat)

## Files Created/Modified

- `src/server/products/update-product-images.ts` - `updateProductImages()` Server Action
- `src/lib/crop-image.ts` - canvas-based crop-to-Blob helper
- `src/components/admin/product-image-uploader.tsx` - crop/upload/reorder/cover client component
- `src/app/admin/(shell)/produtos/[id]/page.tsx` - includes `images`, renders `ProductImageUploader`
- `package.json` / `package-lock.json` - added `react-easy-crop` (`@dnd-kit/*` already present from plan 02-10)

## Decisions Made

- Reused the presigned-upload-then-PUT pattern verbatim from `theme-form.tsx` (02-09) and `banner-form.tsx` (02-10) rather than building a new upload helper — same `POST /api/admin/uploads` → `PUT` flow, only the `folder` value (`"products"`) differs
- Reused the already-installed `@dnd-kit/core`/`@dnd-kit/sortable`/`@dnd-kit/utilities` (installed in plan 02-10 for home-layout section reorder) instead of a new drag library, per explicit plan/init-context instruction
- `next/image` rendered with `unoptimized` for R2-hosted previews — matches the existing precedent in `banner-form.tsx`/`theme-preview.tsx` since `next.config.ts` has no `remotePatterns` configured for the R2 public URL host

## Deviations from Plan

None — plan executed as written. `@dnd-kit` packages were already installed (per plan's own note referencing 02-10), so only `react-easy-crop` needed installing.

## Issues Encountered

None.

## User Setup Required

None — reuses already-configured R2 credentials and the existing `/api/admin/uploads` route; no new environment variables.

## Next Phase Readiness

- PROD-03 fully satisfied: multi-image upload, crop, drag-reorder, and cover-photo selection work end-to-end against R2 and persist to `ProductImage` rows
- **Phase 2 (Admin Panel) is now fully complete — all 10 plans (02-01 through 02-10) done**
- Phase 3 (storefront) can read `product.images` (ordered by `sortOrder`, with `isCover` flag) directly for PDP galleries and product-card thumbnails — no reimplementation needed
- No blockers for Phase 3

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 3 key files verified present (update-product-images.ts, product-image-uploader.tsx, crop-image.ts); both task commits (418ecef, 637838f) verified in git log.
