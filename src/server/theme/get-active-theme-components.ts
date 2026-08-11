import "server-only";
import { getThemeSettings } from "./update-theme";
import { THEME_REGISTRY } from "@/components/storefront/themes/registry";
import type { ThemeComponentSet } from "@/components/storefront/themes/types";

export async function getActiveThemeComponents(): Promise<ThemeComponentSet> {
  const { preset } = await getThemeSettings();
  return THEME_REGISTRY[preset];
}
