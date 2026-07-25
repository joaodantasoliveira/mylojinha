"use server";

import { getAdminSession } from "@/server/auth/session";
import { getStoreSettings } from "@/server/settings/get-settings";
import { updateStoreSettings } from "@/server/settings/update-settings";
import { bannerSchema, type BannerInput } from "@/lib/validations/banner";
import type { Prisma } from "@prisma/client";

/**
 * Banners are a Json-array `store_settings` value (key `home.banners`), not
 * a relational table — matches ARCHITECTURE.md's explicit design for
 * "structured objects like banner schedule/link/image". All mutations do a
 * read-modify-write of the full array and replace the key atomically via
 * updateStoreSettings (which already calls revalidateTag internally). This
 * is intentionally accepted for the single-admin-operator scope (see plan
 * 02-10's threat model, T-02-23) — do NOT attempt a partial-array Prisma
 * update, `StoreSetting.value` is opaque Json.
 */
export async function getBanners(): Promise<BannerInput[]> {
  const settings = await getStoreSettings();
  const raw = settings["home.banners"];
  if (!Array.isArray(raw)) return [];
  return raw as BannerInput[];
}

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }
}

export async function createBanner(input: BannerInput): Promise<BannerInput> {
  await requireAdmin();
  const data = bannerSchema.parse(input);
  const current = await getBanners();
  const next = [...current, data];
  await updateStoreSettings({ "home.banners": next as unknown as Prisma.InputJsonValue });
  return data;
}

export async function updateBanner(id: string, input: BannerInput): Promise<BannerInput> {
  await requireAdmin();
  const data = bannerSchema.parse(input);
  const current = await getBanners();
  const next = current.map((banner) => (banner.id === id ? data : banner));
  await updateStoreSettings({ "home.banners": next as unknown as Prisma.InputJsonValue });
  return data;
}

export async function deleteBanner(id: string): Promise<void> {
  await requireAdmin();
  const current = await getBanners();
  const next = current.filter((banner) => banner.id !== id);
  await updateStoreSettings({ "home.banners": next as unknown as Prisma.InputJsonValue });
}
