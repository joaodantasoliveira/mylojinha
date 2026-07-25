"use server";

import { getAdminSession } from "@/server/auth/session";
import { getStoreSettings } from "@/server/settings/get-settings";
import { updateStoreSettings } from "@/server/settings/update-settings";
import { themeSchema, THEME_FONT_OPTIONS, type ThemeInput } from "@/lib/validations/theme";

function normalizeFontFamily(value: unknown): ThemeInput["fontFamily"] {
  if (typeof value === "string") {
    const lower = value.toLowerCase();
    const match = THEME_FONT_OPTIONS.find((option) => option === lower);
    if (match) return match;
  }
  return "geist";
}

/**
 * Reads the theme.* keys from the existing store_settings mechanism
 * (Phase 1), plucking with the seeded defaults as fallback (Phase 1 seed
 * data already has 6 theme.* rows — do not assume empty).
 */
export async function getThemeSettings(): Promise<ThemeInput> {
  const settings = await getStoreSettings();
  return {
    primaryColor: (settings["theme.primaryColor"] as string | undefined) ?? "#111827",
    secondaryColor: (settings["theme.secondaryColor"] as string | undefined) ?? "#6b7280",
    ctaColor: (settings["theme.ctaColor"] as string | undefined) ?? "#f97316",
    fontFamily: normalizeFontFamily(settings["theme.fontFamily"]),
    logoUrl: (settings["theme.logoUrl"] as string | undefined) ?? "",
    faviconUrl: (settings["theme.faviconUrl"] as string | undefined) ?? "",
  };
}

/**
 * Writes the theme.* keys through the existing store_settings mechanism
 * (updateStoreSettings + revalidateTag), reused verbatim rather than
 * writing directly to prisma.storeSetting — no-deploy propagation for the
 * storefront's future read side (Phase 3) comes for free from this reuse.
 */
export async function updateTheme(input: ThemeInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = themeSchema.parse(input);

  await updateStoreSettings({
    "theme.primaryColor": data.primaryColor,
    "theme.secondaryColor": data.secondaryColor,
    "theme.ctaColor": data.ctaColor,
    "theme.fontFamily": data.fontFamily,
    "theme.logoUrl": data.logoUrl ?? "",
    "theme.faviconUrl": data.faviconUrl ?? "",
  });
}
