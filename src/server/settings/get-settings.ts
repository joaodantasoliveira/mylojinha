import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/server/db/prisma";

export type StoreSettingsMap = Record<string, unknown>;

export const STORE_SETTINGS_TAG = "store-settings";

export async function getStoreSettings(): Promise<StoreSettingsMap> {
  return unstable_cache(
    async () => {
      const rows = await prisma.storeSetting.findMany();
      return Object.fromEntries(rows.map((r) => [r.key, r.value]));
    },
    ["store-settings"],
    { tags: [STORE_SETTINGS_TAG] },
  )();
}
