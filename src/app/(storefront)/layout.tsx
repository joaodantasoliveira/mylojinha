import "server-only";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { getThemeSettings } from "@/server/theme/update-theme";
import { getActiveFreeShippingThreshold } from "@/server/storefront/shipping";
import { getPixelSettings } from "@/server/settings/update-pixels";
import { getActiveThemeComponents } from "@/server/theme/get-active-theme-components";
import { buildAnnouncementSlots } from "@/lib/announcement-slots";
import { Toaster } from "@/components/ui/sonner";
import { PixelScripts } from "@/components/pixels/pixel-scripts";
import { PageViewTracker } from "@/components/pixels/page-view-tracker";

// "geist" maps back to the root layout's own --font-sans var (see
// src/app/layout.tsx) rather than a separate --font-geist var, since Geist
// is the admin-shared default font and already registers --font-sans.
const FONT_VAR_MAP = {
  geist: "var(--font-sans)",
  inter: "var(--font-inter)",
  roboto: "var(--font-roboto)",
} as const;

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [theme, freeShippingThresholdCents, pixels, themeComponents] = await Promise.all([
    getThemeSettings(),
    getActiveFreeShippingThreshold(),
    getPixelSettings(),
    getActiveThemeComponents(),
  ]);
  const slots = buildAnnouncementSlots(freeShippingThresholdCents);
  return (
    <NuqsAdapter>
      <div
        style={
          {
            "--color-primary": theme.primaryColor,
            "--color-secondary": theme.secondaryColor,
            "--color-cta": theme.ctaColor,
            "--font-sans": FONT_VAR_MAP[theme.fontFamily],
          } as React.CSSProperties
        }
        className="flex min-h-screen flex-col bg-background text-foreground"
      >
        <themeComponents.AnnouncementStrip slots={slots} />
        <themeComponents.Header logoUrl={theme.logoUrl || null} />
        <main className="flex-1">{children}</main>
        <themeComponents.Footer />
        <themeComponents.CartDrawer freeShippingThresholdCents={freeShippingThresholdCents} />
        <Toaster />
        <PixelScripts
          metaPixelId={pixels.metaPixelId}
          ga4Id={pixels.ga4Id}
          tiktokPixelId={pixels.tiktokPixelId}
        />
        <PageViewTracker />
      </div>
    </NuqsAdapter>
  );
}
