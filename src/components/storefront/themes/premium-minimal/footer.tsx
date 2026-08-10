import type { ThemeFooterProps } from "../types";

export function Footer(_props: ThemeFooterProps) {
  return (
    <footer className="bg-muted px-4 py-12 md:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 text-center">
        <p className="text-[22px] font-semibold leading-[1.2] text-foreground">Minha Loja</p>
        <p className="text-base leading-[1.5] text-muted-foreground">Pagamento via Pix e cartão</p>
      </div>
    </footer>
  );
}
