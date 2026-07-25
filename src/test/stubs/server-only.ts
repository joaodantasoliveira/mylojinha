// Stub for the "server-only" package under Vitest.
//
// Next.js's bundler resolves bare `import "server-only"` to a no-op module
// when the importing file ends up in a server bundle (and to a throwing
// module when it ends up in a client bundle) — that resolution is a
// webpack/turbopack-specific alias, not plain Node module resolution.
// Vitest runs modules through plain Node resolution, so the real
// "server-only" package (which unconditionally throws on import) would fail
// every unit test that imports a server-only-guarded module. This stub is
// aliased in vitest.config.ts so `import "server-only"` is a true no-op in
// the test environment, matching Next's server-bundle behavior.
export {};
