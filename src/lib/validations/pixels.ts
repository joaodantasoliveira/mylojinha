import { z } from "zod";

/**
 * Pixel/tracking ID settings — all optional since a store may not use all
 * three tracking platforms. Values are stored as free-form strings (not
 * validated against a platform-specific ID format) since Meta/GA4/TikTok
 * pixel ID formats vary and are opaque to this app; the storefront (Phase 3)
 * will simply inject whatever string is configured here.
 */
export const pixelSettingsSchema = z.object({
  metaPixelId: z.string().optional(),
  ga4Id: z.string().optional(),
  tiktokPixelId: z.string().optional(),
});

export type PixelSettingsInput = z.infer<typeof pixelSettingsSchema>;
