"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCheckoutStore } from "@/store/checkout-store";
import { useCartStore, cartSubtotalCents } from "@/store/cart-store";
import { submitOrderAction } from "@/server/orders/submit-order-action";
import { formatMoneyBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import type { CreateOrderInput } from "@/server/orders/create-order";
import type { CardCharge } from "@/server/payments/payment-provider";

type StockConflictDetail = { variantId: string; title: string; available: number };

/**
 * Step 4 — Revisão (CHK-04). Order summary + explicit final submit, calling
 * createOrder exactly once per tap (submit button disabled while pending —
 * T-04-13). Handles every CreateOrderResult variant with a specific,
 * actionable message, including the synchronous card-decline case, which
 * must be handled entirely here (never a redirect to a generic error, never
 * a dead end — T-04-19).
 */
export function RevisaoForm() {
  const router = useRouter();
  const checkoutState = useCheckoutStore();
  const cartItems = useCartStore((s) => s.items);
  const cartClear = useCartStore((s) => s.clear);
  const cartUpdateQuantity = useCartStore((s) => s.updateQuantity);

  const [redirecting, setRedirecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [declinedPayment, setDeclinedPayment] = useState<CardCharge | null>(null);
  const [stockConflicts, setStockConflicts] = useState<StockConflictDetail[] | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [genericError, setGenericError] = useState<string | null>(null);

  useEffect(() => {
    if (!checkoutState.paymentMethod) {
      setRedirecting(true);
      router.replace("/checkout/pagamento");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutState.paymentMethod]);

  const subtotal = cartSubtotalCents(cartItems);
  const discount = checkoutState.coupon?.discountCents ?? 0;
  const shippingCents = checkoutState.coupon?.freeShipping ? 0 : (checkoutState.shipping?.priceCents ?? 0);
  const total = subtotal - discount + shippingCents;

  function buildInput(paymentMethod: "pix" | "credit_card"): CreateOrderInput {
    return {
      items: cartItems.map((item) => ({ variantId: item.id, quantity: item.quantity })),
      customer: checkoutState.customer!,
      shippingAddress: checkoutState.address!,
      shippingRuleId: checkoutState.shipping!.ruleId,
      couponCode: checkoutState.coupon?.code,
      paymentMethod,
      installments: paymentMethod === "credit_card" ? checkoutState.installments : undefined,
      cardToken: paymentMethod === "credit_card" ? (checkoutState.cardToken ?? undefined) : undefined,
    };
  }

  async function submit(paymentMethod: "pix" | "credit_card") {
    setIsSubmitting(true);
    setDeclinedPayment(null);
    setStockConflicts(null);
    setCouponError(null);
    setGenericError(null);

    const result = await submitOrderAction(buildInput(paymentMethod));

    if (result.ok) {
      const payment = result.payment;
      const isCard = "installments" in payment;
      if (isCard && payment.status === "rejected") {
        // Synchronous card decline — order/Payment rows exist, but never
        // navigate away and never clear the cart (T-04-19).
        setDeclinedPayment(payment);
        setIsSubmitting(false);
        return;
      }

      cartClear();
      checkoutState.setOrderId(result.orderId);
      router.push(`/checkout/obrigado/${result.orderId}`);
      return;
    }

    if (result.error === "stock_conflict") {
      setStockConflicts(result.details);
      setIsSubmitting(false);
      return;
    }

    if (result.error === "coupon_invalid") {
      checkoutState.setCoupon(null);
      setCouponError("Cupom inválido ou expirado.");
      setIsSubmitting(false);
      return;
    }

    setGenericError("Não foi possível concluir o pedido. Tente novamente.");
    setIsSubmitting(false);
  }

  function handleSubmitClick() {
    if (isSubmitting) return;
    void submit(checkoutState.paymentMethod!);
  }

  function handleRetrySameMethod() {
    setDeclinedPayment(null);
    router.push("/checkout/pagamento");
  }

  function handleSwitchToPix() {
    checkoutState.setPaymentMethod("pix");
    void submit("pix");
  }

  function handleUpdateCart() {
    if (!stockConflicts) return;
    for (const conflict of stockConflicts) {
      cartUpdateQuantity(conflict.variantId, conflict.available);
    }
    setStockConflicts(null);
  }

  if (redirecting || !checkoutState.paymentMethod) {
    return null;
  }

  const submitLabel =
    checkoutState.paymentMethod === "pix" ? "Pagar com Pix" : `Pagar ${formatMoneyBRL(total)}`;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pb-24 md:px-6 lg:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">Revise seu pedido</h1>
        <Link
          href="/carrinho"
          className="text-[13px] font-semibold leading-[1.3] text-muted-foreground hover:text-foreground"
        >
          Editar carrinho
        </Link>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
        {cartItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[16px] leading-[1.5] text-foreground">{item.title}</p>
              {item.variantLabel && (
                <p className="text-[13px] leading-[1.3] text-muted-foreground">{item.variantLabel}</p>
              )}
              <p className="text-[13px] leading-[1.3] text-muted-foreground">Qtd: {item.quantity}</p>
            </div>
            <span className="text-[16px] leading-[1.5] text-foreground">
              {formatMoneyBRL(item.unitPriceCents * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border p-4">
        <div className="flex justify-between text-[16px] leading-[1.5] text-muted-foreground">
          <span>Subtotal</span>
          <span>{formatMoneyBRL(subtotal)}</span>
        </div>
        <div className="flex justify-between text-[16px] leading-[1.5] text-muted-foreground">
          <span>Frete</span>
          <span>{shippingCents === 0 ? "Grátis" : formatMoneyBRL(shippingCents)}</span>
        </div>
        {checkoutState.coupon && (
          <div className="flex justify-between text-[16px] leading-[1.5] text-[#16a34a]">
            <span>Desconto</span>
            <span>-{formatMoneyBRL(discount)}</span>
          </div>
        )}
        <div className="mt-2 flex justify-between border-t border-border pt-2">
          <span className="text-[16px] leading-[1.5] font-semibold text-foreground">Total</span>
          <span className="text-[32px] leading-[1.15] font-semibold text-foreground">
            {formatMoneyBRL(total)}
          </span>
        </div>
      </div>

      {declinedPayment && (
        <div className="flex flex-col gap-3 rounded-lg border border-destructive p-4">
          <p className="text-[16px] leading-[1.5] text-destructive">
            Pagamento recusado. Verifique os dados do cartão ou tente outra forma de pagamento.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={handleRetrySameMethod}>
              Tentar novamente
            </Button>
            <Button type="button" onClick={handleSwitchToPix} disabled={isSubmitting}>
              Pagar com Pix
            </Button>
          </div>
        </div>
      )}

      {stockConflicts && (
        <div className="flex flex-col gap-3 rounded-lg border border-destructive p-4">
          {stockConflicts.map((conflict) => (
            <p key={conflict.variantId} className="text-[16px] leading-[1.5] text-destructive">
              {conflict.title} não está mais disponível na quantidade selecionada. Restam{" "}
              {conflict.available} unidades.
            </p>
          ))}
          <Button type="button" variant="outline" className="w-fit" onClick={handleUpdateCart}>
            Atualizar carrinho
          </Button>
        </div>
      )}

      {couponError && (
        <div className="flex flex-col gap-2 rounded-lg border border-destructive p-4">
          <p className="text-[16px] leading-[1.5] text-destructive">{couponError}</p>
          <Link
            href="/checkout/pagamento"
            className="w-fit text-[13px] font-semibold leading-[1.3] text-muted-foreground hover:text-foreground"
          >
            Voltar
          </Link>
        </div>
      )}

      {genericError && (
        <p className="text-[16px] leading-[1.5] text-destructive">{genericError}</p>
      )}

      {!declinedPayment && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center border-t border-border bg-background px-4 pb-[env(safe-area-inset-bottom)] lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:px-0 lg:pb-0">
          <Button
            type="button"
            onClick={handleSubmitClick}
            disabled={isSubmitting}
            className="h-11 w-full bg-[var(--color-cta)] text-white hover:bg-[var(--color-cta)]/90"
          >
            {isSubmitting ? "Processando pagamento..." : submitLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
