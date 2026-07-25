"use server";

import { getAdminSession } from "@/server/auth/session";
import { getStoreSettings } from "@/server/settings/get-settings";
import { updateStoreSettings } from "@/server/settings/update-settings";
import { homeLayoutSchema, type HomeSectionInput } from "@/lib/validations/home-layout";
import type { Prisma } from "@prisma/client";

/**
 * The home layout is a single Json-array `store_settings` value (key
 * `layout.home.sections`) — the entire section order is always submitted
 * together from the drag-reorder UI, so a full-array replace on every save
 * is correct and race-free (no partial-update path needed here, unlike
 * banners' append/replace-by-id/filter-out-by-id operations).
 */
export async function getHomeLayout(): Promise<HomeSectionInput[]> {
  const settings = await getStoreSettings();
  const raw = settings["layout.home.sections"];
  if (!Array.isArray(raw)) return [];
  return raw as HomeSectionInput[];
}

export async function updateHomeLayout(sections: HomeSectionInput[]): Promise<HomeSectionInput[]> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = homeLayoutSchema.parse(sections);
  await updateStoreSettings({ "layout.home.sections": data as unknown as Prisma.InputJsonValue });
  return data;
}
