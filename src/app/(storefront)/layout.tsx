import "server-only";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { getThemeSettings } from "@/server/theme/update-theme";
import { getActiveFreeShippingThreshold } from "@/server/storefront/shipping";
import { Header } from "@/components/storefront/header";
import { Footer } from "@/components/storefront/footer";
import { CartDrawer } from "@/components/storefront/cart-drawer";
import { Toaster } from "@/components/ui/sonner";

// "geist" maps back to the root layout's own --font-sans var (see
// src/app/layout.tsx) rather than a separate --font-geist var, since Geist
// is the admin-shared default font and already registers --font-sans.
const FONT_VAR_MAP = {
  geist: "var(--font-sans)",
  inter: "var(--font-inter)",
  roboto: "var(--font-roboto)",
} as const;

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [theme, freeShippingThresholdCents] = await Promise.all([
    getThemeSettings(),
    getActiveFreeShippingThreshold(),
  ]);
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
        <Header logoUrl={theme.logoUrl || null} />
        <main className="flex-1">{children}</main>
        <Footer />
        <CartDrawer freeShippingThresholdCents={freeShippingThresholdCents} />
        <Toaster />
      </div>
    </NuqsAdapter>
  );
}
