import type { Metadata } from "next";
import "./globals.css";
import { Geist, Inter, Roboto } from "next/font/google";
import { cn } from "@/lib/utils";

// Geist keeps registering --font-sans (unchanged from Phase 1/2) so the admin
// panel's existing font-sans usage keeps resolving without modification;
// Inter/Roboto register their own additional variables for the storefront's
// runtime font selection (see src/app/(storefront)/layout.tsx FONT_VAR_MAP).
const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-roboto" });

export const metadata: Metadata = {
  title: "Minha Loja",
  description: "Minha Loja — e-commerce",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={cn("font-sans", geist.variable, inter.variable, roboto.variable)}>
      <body>{children}</body>
    </html>
  );
}
