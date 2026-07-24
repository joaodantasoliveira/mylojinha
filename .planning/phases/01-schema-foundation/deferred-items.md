# Deferred Items — Phase 01 Schema Foundation

Out-of-scope issues discovered during execution but not fixed (per executor scope boundary rules — only fix issues directly caused by the current task's changes).

## From Plan 01-03 execution

- **`prisma/seed.ts:140-141` — TS2322 type errors** (`Type 'null' is not assignable to type 'JsonNull | InputJsonValue'`). Pre-existing from plan 01-02's seed script (commit `caa2483`), unrelated to plan 01-03's settings/cache work. Confirmed via `npx tsc --noEmit` before any 01-03 changes were made — same two errors present. Does not block plan 01-03's acceptance criteria (which only require `get-settings.ts`/`update-settings.ts`/the dev route to type-check cleanly). Should be fixed whenever `prisma/seed.ts` is next touched (likely: pass `Prisma.JsonNull` instead of `null` for nullable Json fields).
