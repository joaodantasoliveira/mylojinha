"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCheckoutStore } from "@/store/checkout-store";
import { useCartStore, cartSubtotalCents } from "@/store/cart-store";
import { getInstallmentOptionsAction } from "@/server/payments/installments-action";
import { validateCouponAction } from "@/server/coupons/validate-coupon-action";
import { mockTokenizeCard } from "@/lib/mock-tokenize";
import { formatMoneyBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { InstallmentOption } from "@/server/payments/payment-provider";
import type { CheckoutPaymentMethod } from "@/store/checkout-store";

/**
 * Step 3 — Pagamento (CHK-03, COUP-02). Payment method selection (Pix vs
 * card), installment options rendered from PaymentProvider-shaped data
 * (never hardcoded), and coupon apply/remove. Card fields never post
 * directly to a Server Action — mockTokenizeCard runs client-side first,
 * only the resulting token crosses into checkout-store (never the raw card
 * number/CVV), mirroring the real-gateway tokenization boundary this mock
 * is designed to stand in for.
 */
export function PagamentoForm() {
  const router = useRouter();
  const shipping = useCheckoutStore((s) => s.shipping);
  const coupon = useCheckoutStore((s) => s.coupon);
  const setCoupon = useCheckoutStore((s) => s.setCoupon);
  const paymentMethod = useCheckoutStore((s) => s.paymentMethod);
  const setPaymentMethod = useCheckoutStore((s) => s.setPaymentMethod);
  const installments = useCheckoutStore((s) => s.installments);
  const setInstallments = useCheckoutStore((s) => s.setInstallments);
  const setCardToken = useCheckoutStore((s) => s.setCardToken);
  const cartItems = useCartStore((s) => s.items);

  const [redirecting, setRedirecting] = useState(false);
  const [method, setMethod] = useState<CheckoutPaymentMethod>(paymentMethod ?? "pix");
  const [installmentOptions, setInstallmentOptions] = useState<InstallmentOption[]>([]);
  const [selectedInstallments, setSelectedInstallments] = useState(installments || 1);

  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardError, setCardError] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState(coupon?.code ?? "");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const subtotal = cartSubtotalCents(cartItems);
  const discount = coupon?.discountCents ?? 0;
  const shippingCents = coupon?.freeShipping ? 0 : (shipping?.priceCents ?? 0);
  const total = subtotal - discount + shippingCents;

  useEffect(() => {
    if (!shipping) {
      setRedirecting(true);
      router.replace("/checkout/entrega");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipping]);

  useEffect(() => {
    if (total <= 0) return;
    void getInstallmentOptionsAction(total).then(setInstallmentOptions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const maxInstallments =
    installmentOptions.length > 0
      ? Math.max(...installmentOptions.map((o) => o.installments))
      : 12;

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    const result = await validateCouponAction(couponInput.trim(), subtotal);
    setCouponLoading(false);
    if (result.ok) {
      setCoupon({
        code: result.coupon.code,
        discountCents: result.discountCents,
        freeShipping: result.freeShipping,
      });
      setCouponInput(result.coupon.code);
    } else {
      setCouponError("Cupom inválido ou expirado.");
    }
  }

  function handleRemoveCoupon() {
    setCoupon(null);
    setCouponInput("");
    setCouponError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCardError(null);

    if (method === "credit_card") {
      if (!cardNumber.trim() || !cardExpiry.trim() || !cardCvv.trim()) {
        setCardError("Preencha todos os dados do cartão.");
        return;
      }
      const token = mockTokenizeCard(cardNumber, cardCvv, cardExpiry);
      setCardToken(token);
      setInstallments(selectedInstallments);
    } else {
      setCardToken(null);
      setInstallments(1);
    }

    setPaymentMethod(method);
    router.push("/checkout/revisao");
  }

  if (redirecting || !shipping) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex max-w-4xl flex-col gap-6 px-4 md:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">Forma de pagamento</h1>
        <Link
          href="/checkout/entrega"
          className="text-[13px] font-semibold leading-[1.3] text-muted-foreground hover:text-foreground"
        >
          Voltar
        </Link>
      </div>

      <RadioGroup
        value={method}
        onValueChange={(value) => setMethod(value as CheckoutPaymentMethod)}
        className="flex flex-col gap-3"
      >
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border p-4">
          <RadioGroupItem value="pix" />
          <div>
            <span className="block text-[13px] font-semibold leading-[1.3] text-foreground">Pix</span>
            <span className="block text-[16px] leading-[1.5] text-muted-foreground">
              Aprovação em poucos minutos
            </span>
          </div>
        </label>

        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border p-4">
          <RadioGroupItem value="credit_card" />
          <div>
            <span className="block text-[13px] font-semibold leading-[1.3] text-foreground">
              Cartão de crédito
            </span>
            <span className="block text-[16px] leading-[1.5] text-muted-foreground">
              Em até {maxInstallments}x
            </span>
          </div>
        </label>
      </RadioGroup>

      {method === "credit_card" && (
        <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="cardNumber">Número do cartão</Label>
              <Input
                id="cardNumber"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
              />
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-32">
              <Label htmlFor="cardExpiry">Validade</Label>
              <Input
                id="cardExpiry"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/AA"
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
              />
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-24">
              <Label htmlFor="cardCvv">CVV</Label>
              <Input
                id="cardCvv"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="000"
                value={cardCvv}
                onChange={(e) => setCardCvv(e.target.value)}
              />
            </div>
          </div>
          {cardError && (
            <span className="text-[13px] leading-[1.3] text-destructive">{cardError}</span>
          )}

          {installmentOptions.length > 0 && (
            <RadioGroup
              value={String(selectedInstallments)}
              onValueChange={(value) => setSelectedInstallments(Number(value))}
              className="flex flex-col gap-2"
            >
              {installmentOptions.map((option) => (
                <label
                  key={option.installments}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border p-3"
                >
                  <RadioGroupItem value={String(option.installments)} />
                  <span className="text-[16px] leading-[1.5] text-foreground">
                    {option.installments}x de {formatMoneyBRL(option.amountPerInstallmentCents)}{" "}
                    <span className="text-muted-foreground">
                      {option.hasInterest ? "com juros" : "sem juros"} — total{" "}
                      {formatMoneyBRL(option.totalAmountCents)}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 rounded-lg border border-border p-4">
        <Label htmlFor="coupon">Cupom de desconto</Label>
        {coupon ? (
          <div className="flex items-center justify-between">
            <span className="text-[16px] leading-[1.5] font-semibold text-[#16a34a]">
              Cupom aplicado: -{formatMoneyBRL(coupon.discountCents)}
            </span>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="text-[13px] font-semibold leading-[1.3] text-muted-foreground hover:text-destructive"
            >
              Remover
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Input
                id="coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Digite o código"
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponInput.trim()}
              >
                Aplicar
              </Button>
            </div>
            {couponError && (
              <span className="text-[13px] leading-[1.3] text-destructive">{couponError}</span>
            )}
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center border-t border-border bg-background px-4 pb-[env(safe-area-inset-bottom)] lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:px-0 lg:pb-0">
        <Button type="submit" className="h-11 w-full bg-[var(--color-cta)] text-white hover:bg-[var(--color-cta)]/90">
          Continuar
        </Button>
      </div>
    </form>
  );
}
