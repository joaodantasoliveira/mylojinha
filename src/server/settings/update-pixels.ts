"use server";

import { getAdminSession } from "@/server/auth/session";
import { getStoreSettings } from "@/server/settings/get-settings";
import { updateStoreSettings } from "@/server/settings/update-settings";
import { pixelSettingsSchema, type PixelSettingsInput } from "@/lib/validations/pixels";

/**
 * Reads the three pixel/tracking IDs from the existing store_settings
 * mechanism (Phase 1), plucking the "pixels.*" keys with empty-string
 * fallbacks for the form's initial values.
 */
export async function getPixelSettings(): Promise<PixelSettingsInput> {
  const settings = await getStoreSettings();
  return {
    metaPixelId: (settings["pixels.metaPixelId"] as string | undefined) ?? "",
    ga4Id: (settings["pixels.ga4Id"] as string | undefined) ?? "",
    tiktokPixelId: (settings["pixels.tiktokPixelId"] as string | undefined) ?? "",
  };
}

/**
 * Writes the three pixel/tracking IDs through the existing store_settings
 * mechanism (updateStoreSettings + revalidateTag), reused verbatim rather
 * than writing directly to prisma.storeSetting.
 */
export async function updatePixelSettings(input: PixelSettingsInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = pixelSettingsSchema.parse(input);

  await updateStoreSettings({
    "pixels.metaPixelId": data.metaPixelId ?? "",
    "pixels.ga4Id": data.ga4Id ?? "",
    "pixels.tiktokPixelId": data.tiktokPixelId ?? "",
  });
}
