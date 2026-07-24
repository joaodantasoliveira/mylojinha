import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Minha Loja",
  description: "Minha Loja — e-commerce",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
