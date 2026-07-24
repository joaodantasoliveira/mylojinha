// This script runs standalone via tsx, outside the Next.js process, so it
// cannot import src/server/db/prisma.ts directly: that module is guarded by
// `import "server-only"`, which Next's bundler resolves internally but plain
// tsx/node cannot resolve at all (no `server-only` package is installed as a
// dependency — Next provides it only within its own build pipeline). This
// mirrors the same standalone-client pattern established by prisma/seed.ts
// in plan 01-02 for exactly this reason.
import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// .env.local must be loaded explicitly here too, same as prisma.config.ts does.
config({ path: ".env.local" });

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const concurrency = 20;
  const results = await Promise.allSettled(
    Array.from({ length: concurrency }, () => prisma.product.count()),
  );
  const failures = results.filter((r) => r.status === "rejected");
  if (failures.length > 0) {
    console.error(`${failures.length}/${concurrency} concurrent queries failed`);
    for (const f of failures) {
      if (f.status === "rejected") console.error(f.reason);
    }
    process.exit(1);
  }
  console.log(`PASS: all ${concurrency} concurrent queries succeeded against the pooled connection`);
  await prisma.$disconnect();
}

main();
