import type { ThemePreset } from "@/lib/theme-preset";
import type { ThemeComponentSet } from "./types";
import { premiumMinimalTheme } from "./premium-minimal";
import { boutiqueConfiancaTheme } from "./boutique-confianca";
import { editorialLuxoTheme } from "./editorial-luxo";
import { lojaCompletaTheme } from "./loja-completa";
import { streetwearBoldTheme } from "./streetwear-bold";

export const THEME_REGISTRY: Record<ThemePreset, ThemeComponentSet> = {
  "premium-minimal": premiumMinimalTheme,
  "boutique-confianca": boutiqueConfiancaTheme,
  "editorial-luxo": editorialLuxoTheme,
  "loja-completa": lojaCompletaTheme,
  "streetwear-bold": streetwearBoldTheme,
};
