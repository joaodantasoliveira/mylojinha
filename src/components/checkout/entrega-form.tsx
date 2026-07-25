"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { addressSchema, type AddressInput } from "@/lib/validations/checkout";
import { useCheckoutStore } from "@/store/checkout-store";
import { useCartStore, cartSubtotalCents } from "@/store/cart-store";
import { lookupCepAction, getShippingCostAction } from "@/server/storefront/cep-action";
import { formatMoneyBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CepLookupStatus = "idle" | "loading" | "success" | "failure";
type ShippingStatus = "idle" | "loading" | "success" | "none";
type ShippingCostResult = Awaited<ReturnType<typeof getShippingCostAction>>;

/**
 * Step 2 — Entrega (CHK-02, SHIP-02). CEP autofill via ViaCEP (never blocks
 * "Continuar" per Pitfall 8 / threat T-04-09) and calculated shipping cost
 * display. "Continuar" is disabled only by react-hook-form's own field
 * validation, never by ViaCEP/shipping-lookup loading state.
 */
export function EntregaForm() {
  const router = useRouter();
  const address = useCheckoutStore((s) => s.address);
  const setAddress = useCheckoutStore((s) => s.setAddress);
  const shipping = useCheckoutStore((s) => s.shipping);
  const setShipping = useCheckoutStore((s) => s.setShipping);
  const cartItems = useCartStore((s) => s.items);

  const [cepStatus, setCepStatus] = useState<CepLookupStatus>("idle");
  const [shippingStatus, setShippingStatus] = useState<ShippingStatus>("idle");
  const [shippingResult, setShippingResult] = useState<ShippingCostResult>(null);
  const [waitingForShippingMessage, setWaitingForShippingMessage] = useState(false);

  const cepInputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLookedUpCep = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: address ?? {
      cep: "",
      street: "",
      number: "",
      complement: "",
      neighborhood: "",
      city: "",
      state: "",
    },
  });

  const cepValue = watch("cep");

  async function runLookups(digits: string) {
    setCepStatus("loading");
    setShippingStatus("loading");
    setWaitingForShippingMessage(false);

    const [addressResult, shippingCostResult] = await Promise.all([
      lookupCepAction(digits),
      getShippingCostAction(digits),
    ]);

    if (addressResult) {
      setValue("street", addressResult.street, { shouldValidate: true });
      setValue("neighborhood", addressResult.neighborhood, { shouldValidate: true });
      setValue("city", addressResult.city, { shouldValidate: true });
      setValue("state", addressResult.state, { shouldValidate: true });
      setCepStatus("success");
    } else {
      setCepStatus("failure");
    }

    if (shippingCostResult) {
      setShipping({
        ruleId: shippingCostResult.ruleId,
        label: shippingCostResult.label,
        priceCents: shippingCostResult.priceCents,
        estimatedDays: shippingCostResult.estimatedDays,
      });
      setShippingResult(shippingCostResult);
      setShippingStatus("success");
    } else {
      setShippingResult(null);
      setShippingStatus("none");
    }
  }

  useEffect(() => {
    const digits = (cepValue ?? "").replace(/\D/g, "");
    if (digits.length !== 8 || digits === lastLookedUpCep.current) {
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      lastLookedUpCep.current = digits;
      void runLookups(digits);
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cepValue]);

  function handleVerifyOtherCep() {
    setShippingStatus("idle");
    setShippingResult(null);
    lastLookedUpCep.current = null;
    setValue("cep", "");
    cepInputRef.current?.focus();
  }

  function onSubmit(data: AddressInput) {
    if (!shipping) {
      setWaitingForShippingMessage(true);
      return;
    }
    setAddress(data);
    router.push("/checkout/pagamento");
  }

  const subtotal = cartSubtotalCents(cartItems);
  const isFreeShipping =
    shippingResult?.freeShippingThresholdCents != null &&
    subtotal >= shippingResult.freeShippingThresholdCents;

  const { ref: cepRegisterRef, ...cepRegisterRest } = register("cep");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto flex max-w-4xl flex-col gap-6 px-4 md:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">Endereço de entrega</h1>
        <Link
          href="/checkout/identificacao"
          className="text-[13px] font-semibold leading-[1.3] text-muted-foreground hover:text-foreground"
        >
          Voltar
        </Link>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex max-w-xs flex-col gap-1.5">
          <Label htmlFor="cep">CEP</Label>
          <Input
            id="cep"
            placeholder="00000-000"
            inputMode="numeric"
            autoComplete="postal-code"
            {...cepRegisterRest}
            ref={(node) => {
              cepRegisterRef(node);
              cepInputRef.current = node;
            }}
            aria-invalid={!!errors.cep}
          />
          {errors.cep && (
            <span className="text-[13px] leading-[1.3] text-destructive">{errors.cep.message}</span>
          )}
          {cepStatus === "success" && (
            <span className="text-[13px] leading-[1.3] font-semibold text-[#16a34a]">
              Endereço encontrado
            </span>
          )}
          {cepStatus === "failure" && (
            <span className="text-[13px] leading-[1.3] text-muted-foreground">
              Não conseguimos buscar seu endereço automaticamente. Preencha os campos abaixo.
            </span>
          )}
        </div>

        {shippingStatus === "success" && shippingResult && (
          <p className="text-[16px] leading-[1.5]">
            {isFreeShipping ? (
              <span className="font-semibold text-[#16a34a]">Frete grátis</span>
            ) : (
              <span>Frete: {formatMoneyBRL(shippingResult.priceCents)}</span>
            )}
          </p>
        )}

        {shippingStatus === "none" && (
          <div className="flex flex-col gap-2">
            <p className="text-[16px] leading-[1.5] text-destructive">
              Não entregamos nesse CEP no momento.
            </p>
            <Button type="button" variant="outline" className="w-fit" onClick={handleVerifyOtherCep}>
              Verificar outro CEP
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="street">Rua</Label>
            <Input id="street" autoComplete="address-line1" {...register("street")} aria-invalid={!!errors.street} />
            {errors.street && (
              <span className="text-[13px] leading-[1.3] text-destructive">{errors.street.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="number">Número</Label>
            <Input id="number" {...register("number")} aria-invalid={!!errors.number} />
            {errors.number && (
              <span className="text-[13px] leading-[1.3] text-destructive">{errors.number.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="complement">Complemento</Label>
            <Input id="complement" autoComplete="address-line2" {...register("complement")} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="neighborhood">Bairro</Label>
            <Input id="neighborhood" {...register("neighborhood")} aria-invalid={!!errors.neighborhood} />
            {errors.neighborhood && (
              <span className="text-[13px] leading-[1.3] text-destructive">{errors.neighborhood.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="city">Cidade</Label>
            <Input id="city" {...register("city")} aria-invalid={!!errors.city} />
            {errors.city && (
              <span className="text-[13px] leading-[1.3] text-destructive">{errors.city.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="state">Estado</Label>
            <Input id="state" maxLength={2} {...register("state")} aria-invalid={!!errors.state} />
            {errors.state && (
              <span className="text-[13px] leading-[1.3] text-destructive">{errors.state.message}</span>
            )}
          </div>
        </div>

        {waitingForShippingMessage && (
          <p className="text-[13px] leading-[1.3] text-destructive">
            Aguarde o cálculo do frete ou tente novamente.
          </p>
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
