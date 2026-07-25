// Standalone script to seed the single admin account. Mirrors prisma/seed.ts's
// pattern of building its own PrismaClient + PrismaPg + Pool instead of
// importing src/server/db/prisma.ts, which is guarded by `import "server-only"`
// and unresolvable outside Next's bundler under plain tsx/node.
import { config } from "dotenv";
config({ path: ".env.local" });

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      "Missing ADMIN_EMAIL and/or ADMIN_PASSWORD in .env.local — cannot create admin account.",
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  // disableSignUp is intentionally false here (unlike src/server/auth/auth.ts):
  // this instance is never exposed over HTTP — it only exists to let this
  // offline, operator-run script create the single admin account. The real
  // app instance (auth.ts) keeps disableSignUp: true, so no public route can
  // ever create a second account.
  const authInstance = betterAuth({
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    emailAndPassword: { enabled: true, disableSignUp: false },
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
  });

  const result = await authInstance.api.signUpEmail({
    body: { email, password, name: "Admin" },
  });

  console.log(`Admin account created: id=${result.user.id} email=${result.user.email}`);

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error("Failed to create admin account:", error);
  process.exit(1);
});
