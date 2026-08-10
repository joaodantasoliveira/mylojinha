/**
 * The 5 selectable storefront visual presets (Phase 3.2 — Multi-Theme
 * Storefront System). Stored as store_settings["theme.preset"] (plain
 * string) through the existing, unmodified getStoreSettings()/
 * updateStoreSettings() mechanism — no schema change. Shared by the admin
 * Theme Editor, the storefront theme resolver, and themeSchema (zod).
 */
export const THEME_PRESET_OPTIONS = [
  "premium-minimal",
  "boutique-confianca",
  "editorial-luxo",
  "loja-completa",
  "streetwear-bold",
] as const;

export type ThemePreset = (typeof THEME_PRESET_OPTIONS)[number];

export const DEFAULT_THEME_PRESET: ThemePreset = "premium-minimal";
