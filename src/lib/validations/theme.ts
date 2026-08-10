import { z } from "zod";
import { THEME_PRESET_OPTIONS, DEFAULT_THEME_PRESET } from "@/lib/theme-preset";

/**
 * Fixed, build-time-resolvable font list — next/font requires font imports
 * to be resolvable at build time, so arbitrary user-uploaded fonts are not
 * supported (per STACK.md's Dynamic Theme System > Fonts row).
 */
export const THEME_FONT_OPTIONS = ["geist", "inter", "roboto"] as const;

export type ThemeFontOption = (typeof THEME_FONT_OPTIONS)[number];

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const themeSchema = z.object({
  primaryColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Cor primária inválida"),
  secondaryColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Cor secundária inválida"),
  ctaColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Cor de destaque (CTA) inválida"),
  fontFamily: z.enum(THEME_FONT_OPTIONS, {
    message: "Fonte inválida",
  }),
  logoUrl: z.union([z.literal(""), z.string().url()]).optional(),
  faviconUrl: z.union([z.literal(""), z.string().url()]).optional(),
  preset: z.enum(THEME_PRESET_OPTIONS).default(DEFAULT_THEME_PRESET),
});

export type ThemeInput = z.infer<typeof themeSchema>;
