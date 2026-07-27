import "server-only";
import { getActiveFreeShippingThreshold } from "@/server/storefront/shipping";
import { CartPageBody } from "@/components/storefront/cart-page-body";

export const metadata = {
  title: "Carrinho",
};

export default async function CarrinhoPage() {
  const freeShippingThresholdCents = await getActiveFreeShippingThreshold();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 lg:py-12">
      <h1 className="mb-6 font-serif text-[22px] font-semibold leading-[1.2] text-foreground">Carrinho</h1>
      <CartPageBody freeShippingThresholdCents={freeShippingThresholdCents} />
    </div>
  );
}
