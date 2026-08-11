import "server-only";
import { getActiveFreeShippingThreshold } from "@/server/storefront/shipping";
import { getActiveThemeComponents } from "@/server/theme/get-active-theme-components";

export const metadata = {
  title: "Carrinho",
};

export default async function CarrinhoPage() {
  const [freeShippingThresholdCents, theme] = await Promise.all([
    getActiveFreeShippingThreshold(),
    getActiveThemeComponents(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 lg:py-12">
      <h1 className="mb-6 font-serif text-[22px] font-semibold leading-[1.2] text-foreground">Carrinho</h1>
      <theme.CartPageBody freeShippingThresholdCents={freeShippingThresholdCents} />
    </div>
  );
}
