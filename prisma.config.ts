import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Next.js conventionally loads `.env.local`, but the Prisma CLI (running outside
// Next's runtime) does not — load it explicitly so `prisma validate`/`db push`/
// `migrate` see DATABASE_URL/DIRECT_URL.
config({ path: ".env.local" });

// Prisma 7 no longer accepts `url`/`directUrl` inside the `datasource` block of
// schema.prisma — CLI-side connection config (migrate, db push, format, validate)
// now lives here instead. The runtime Prisma Client (src/server/db/prisma.ts) is
// wired independently via @prisma/adapter-pg over the pooled DATABASE_URL and does
// NOT read this file. DIRECT_URL (session-mode, port 5432) is used here because
// schema/migration operations must bypass the transaction-mode pooler.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
