import "server-only";
import Link from "next/link";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { getThemeSettings } from "@/server/theme/update-theme";
import { StepProgress } from "@/components/checkout/step-progress";

/**
 * Minimal, distraction-free checkout chrome (04-UI-SPEC.md "Checkout Layout
 * Conventions" — Chrome). Deliberately does NOT reuse the storefront's
 * Header/Footer (no nav/search/cart icon/account menu) — this is a sibling
 * route tree still inside `(storefront)`, so it inherits the parent
 * layout's theme CSS var injection and only adds its own minimal shell on
 * top; it does not re-inject theme vars itself.
 */
export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  const theme = await getThemeSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center justify-center border-b border-border bg-background px-4 md:justify-start md:px-6">
        <Link href="/" className="text-[22px] font-semibold leading-[1.2] text-foreground">
          {theme.logoUrl ? (
            <Image src={theme.logoUrl} alt="Minha Loja" width={120} height={32} className="h-8 w-auto" />
          ) : (
            "Minha Loja"
          )}
        </Link>
      </header>

      <StepProgress />

      <main className="flex-1 pt-16 pb-24 lg:pb-16">{children}</main>

      <footer className="border-t border-border bg-background px-4 py-6 md:px-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2 text-[13px] leading-[1.3] text-muted-foreground">
            <ShieldCheck className="size-4" />
            <span>Ambiente seguro</span>
          </div>
          <div className="flex items-center gap-3 text-[13px] leading-[1.3] text-muted-foreground">
            <span>Pix</span>
            <span>Visa</span>
            <span>Mastercard</span>
            <span>Elo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
