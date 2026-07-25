---
phase: 02-admin-panel
plan: 02
subsystem: infra
tags: [cloudflare-r2, aws-sdk-s3, presigned-url, next-route-handler, better-auth, zod]

requires:
  - phase: 02-admin-panel
    provides: "getAdminSession() (plan 02-01) — Better Auth session helper used to guard the upload route"
provides:
  - "S3Client configured against Cloudflare R2's S3-compatible endpoint (src/server/storage/r2-client.ts)"
  - "createPresignedUpload() helper — content-type allowlisted, 5-minute expiring PutObject presigned URLs (src/server/storage/presign-upload.ts)"
  - "POST /api/admin/uploads Route Handler — authenticated, zod-validated, returns { uploadUrl, publicUrl, key }"
affects: [02-04, 02-09, 02-10]

tech-stack:
  added: ["@aws-sdk/client-s3", "@aws-sdk/s3-request-presigner", sharp, zod]
  patterns:
    - "Shared presigned-upload infrastructure built once in src/server/storage/, reused by every image-bearing admin surface (products, theme logo/favicon, banners) rather than re-implemented per feature"
    - "R2 credentials read directly from R2_ENDPOINT (not derived from R2_ACCOUNT_ID) since .env.local already had a working, tested R2_ENDPOINT value — avoids reconstructing the endpoint string when it's already provided"

key-files:
  created:
    - src/server/storage/r2-client.ts
    - src/server/storage/presign-upload.ts
    - src/app/api/admin/uploads/route.ts
  modified:
    - package.json
    - package-lock.json
    - .env.example

key-decisions:
  - "Used R2_ENDPOINT and R2_PUBLIC_URL env var names (already present and verified working in .env.local) instead of the plan's suggested R2_ACCOUNT_ID-derived endpoint and R2_PUBLIC_URL_BASE name — avoids introducing unused/duplicate env vars when a tested configuration already exists"
  - "sharp installed per plan instructions for future server-side image re-encoding, though not yet wired into any route in this plan (no consumer yet — product/theme/banner upload UIs land in 02-04/02-09/02-10)"

requirements-completed: [PROD-03]

duration: 25min
completed: 2026-07-25
---

# Phase 02 Plan 02: Cloudflare R2 Presigned-Upload Infrastructure Summary

**Reusable Cloudflare R2 presigned-upload mechanism (S3Client + createPresignedUpload() + authenticated Route Handler) verified end-to-end against the live R2 bucket, ready for product/theme/banner image upload UIs in later plans.**

## Performance

- **Duration:** ~25 min
- **Completed:** 2026-07-25
- **Tasks:** 2/2 completed
- **Files modified:** 6 (3 created, 3 modified)

## Accomplishments
- `src/server/storage/r2-client.ts` — `S3Client` configured with `region: "auto"` against R2's S3-compatible endpoint, credentials from env
- `src/server/storage/presign-upload.ts` — `createPresignedUpload({ folder, contentType })` enforces a server-side content-type allowlist (`image/jpeg`, `image/png`, `image/webp`), generates a UUID-based object key under the requested folder (`products`/`banners`/`theme`), and returns a 5-minute expiring presigned `PutObjectCommand` URL plus the resulting public URL
- `src/app/api/admin/uploads/route.ts` — `POST` Route Handler guarded by `getAdminSession()` (401 if no session), zod-validated body (400 on invalid `folder`/`contentType`), delegates to `createPresignedUpload()` and returns `{ uploadUrl, publicUrl, key }`
- `.env.example` documents all six R2 env vars (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_PUBLIC_URL`) with one-line Cloudflare-dashboard-pointing comments
- **Live end-to-end verification performed** (dev server run locally, torn down after): unauthenticated POST → 401; authenticated POST with valid body → 200 with a working presigned URL; a real `PUT` of test bytes against that presigned URL against the live `mylojinha-imagens` bucket → 200; the resulting `publicUrl` fetched → 200 (object actually served via the R2.dev public URL); authenticated POST with `contentType: "application/pdf"` → 400. All three test objects created during verification were deleted from the bucket afterward via a one-off cleanup script.
- `npx next build` succeeds cleanly with the new route (`ƒ /api/admin/uploads` listed as a dynamic route)

## Task Commits

1. **Task 1: R2 client + presigned upload helper** - `24782a9` (feat)
2. **Task 2: Authenticated upload Route Handler** - `280fd9d` (feat)

## Files Created/Modified
- `src/server/storage/r2-client.ts` - `S3Client` instance + `R2_BUCKET`/`R2_PUBLIC_URL_BASE` exports, `server-only` guarded
- `src/server/storage/presign-upload.ts` - `createPresignedUpload()` with content-type allowlist and 5-minute expiry
- `src/app/api/admin/uploads/route.ts` - authenticated, zod-validated POST handler
- `.env.example` - documented six R2 env vars
- `package.json` / `package-lock.json` - added `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `sharp`, `zod`

## Decisions Made
- Read the R2 S3 endpoint directly from `R2_ENDPOINT` rather than constructing it from `R2_ACCOUNT_ID` as the plan's code sample suggested — `.env.local` already had a tested, working `R2_ENDPOINT` value (confirmed live in this session via a real PUT/GET/DELETE), so deriving a second, redundant endpoint string from `R2_ACCOUNT_ID` would only add a path that's never actually exercised. `R2_ACCOUNT_ID` is still documented in `.env.example` since it's the credential-generation context, even though the client itself now reads `R2_ENDPOINT`.
- Same rationale applied to `R2_PUBLIC_URL` (used) vs the plan's suggested `R2_PUBLIC_URL_BASE` name — matched the already-verified `.env.local` variable name instead of introducing a second one.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Adjusted R2 env var names to match already-configured, tested `.env.local` values**
- **Found during:** Task 1
- **Issue:** The plan's code sample constructs the R2 endpoint from `R2_ACCOUNT_ID` and reads `R2_PUBLIC_URL_BASE`, but the orchestrator's provided `.env.local` already has a real, live-tested `R2_ENDPOINT` and `R2_PUBLIC_URL` (verified via a real PUT/GET/DELETE against the bucket in the orchestrator's session prior to this plan running). Using the plan's exact variable names would have required either renaming the working `.env.local` entries or leaving `r2-client.ts` pointed at env vars that don't exist, breaking the client at runtime.
- **Fix:** `r2-client.ts` reads `process.env.R2_ENDPOINT` directly (no string construction) and `process.env.R2_PUBLIC_URL` (renamed from the plan's `R2_PUBLIC_URL_BASE` internal export name, kept as `R2_PUBLIC_URL_BASE` for the exported constant name for readability, but sourced from `R2_PUBLIC_URL`). `.env.example` documents `R2_ENDPOINT` and `R2_PUBLIC_URL` (plus `R2_ACCOUNT_ID` for credential-generation context) instead of the plan's `R2_PUBLIC_URL_BASE`.
- **Files modified:** src/server/storage/r2-client.ts, .env.example
- **Verification:** Live end-to-end test (see Accomplishments) — presigned PUT succeeded against the real bucket, public URL served the uploaded object with HTTP 200
- **Committed in:** 24782a9 (Task 1 commit)

**2. [Rule 3 - Blocking] Installed `zod` (not yet in package.json)**
- **Found during:** Task 2
- **Issue:** The plan flagged this as a possible gap ("Install `zod` if not already present ... may not be installed yet in this repo") — confirmed it was not installed.
- **Fix:** `npm install zod`
- **Files modified:** package.json, package-lock.json
- **Verification:** `npx tsc --noEmit` and `npx next build` both succeed
- **Committed in:** 280fd9d (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 3 - blocking, both anticipated/flagged by the plan itself)
**Impact on plan:** No scope creep — both fixes were necessary to make the code in the plan actually run against the real, already-configured environment. No architectural changes.

## Issues Encountered
- Windows curl (schannel) failed the first live PUT test against R2 with `CRYPT_E_NO_REVOCATION_CHECK` (a local OS-level TLS revocation-check quirk, not an application or R2 issue) — resolved by adding `--ssl-no-revoke` to the verification curl command only; no code changes needed, and no such flag exists in application code (the S3 SDK's own Node HTTPS client is unaffected by this Windows-curl-specific issue).

## User Setup Required

None — `.env.local` already had working, tested R2 credentials (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_PUBLIC_URL`) before this plan ran, per orchestrator context. Nothing further needed from the user.

## Next Phase Readiness
- `POST /api/admin/uploads` is a working, authenticated, content-type-restricted presigned-upload endpoint any later admin surface can call with `{ folder: "products" | "banners" | "theme", contentType: "image/jpeg" | "image/png" | "image/webp" }`
- Plans 02-04 (product images), 02-09 (theme logo/favicon), and 02-10 (banner images) can consume this route directly — no re-implementation needed
- `sharp` is installed but not yet wired to any code path — available for a future server-side re-encoding/thumbnail step if one of the consuming plans decides to add it
- No blockers for 02-03 onward

---
*Phase: 02-admin-panel*
*Completed: 2026-07-25*

## Self-Check: PASSED

All 3 key files verified present (r2-client.ts, presign-upload.ts, route.ts); both task commits (24782a9, 280fd9d) verified in git log.
