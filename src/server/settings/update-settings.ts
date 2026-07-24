"use server";

import { revalidateTag } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { STORE_SETTINGS_TAG } from "./get-settings";
import type { Prisma } from "@prisma/client";

export async function updateStoreSettings(entries: Record<string, Prisma.InputJsonValue>) {
  await prisma.$transaction(
    Object.entries(entries).map(([key, value]) =>
      prisma.storeSetting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      }),
    ),
  );
  // Next.js 16 requires a second `profile` argument to revalidateTag.
  // { expire: 0 } gives immediate expiration (vs. "max"'s stale-while-revalidate),
  // which is required here since callers expect getStoreSettings() to reflect
  // the write immediately on the very next request.
  revalidateTag(STORE_SETTINGS_TAG, { expire: 0 });
}
