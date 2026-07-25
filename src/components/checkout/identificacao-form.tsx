"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { identificationSchema, type IdentificationInput } from "@/lib/validations/checkout";
import { useCheckoutStore } from "@/store/checkout-store";
import { cartItemCount, cartSubtotalCents, useCartStore } from "@/store/cart-store";
import { trackInitiateCheckout } from "@/lib/pixels/pixel-events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Step 1 — Identificação (CHK-01). Guest checkout only, no account creation.
 * Writes to checkout-store on valid submit and advances to /checkout/entrega.
 */
export function IdentificacaoForm() {
  const router = useRouter();
  const customer = useCheckoutStore((s) => s.customer);
  const setCustomer = useCheckoutStore((s) => s.setCustomer);
  const items = useCartStore((s) => s.items);

  useEffect(() => {
    trackInitiateCheckout({ valueCents: cartSubtotalCents(items), itemCount: cartItemCount(items) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IdentificationInput>({
    resolver: zodResolver(identificationSchema),
    defaultValues: customer ?? { name: "", email: "", phone: "" },
  });

  function onSubmit(data: IdentificationInput) {
    setCustomer(data);
    router.push("/checkout/entrega");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto flex max-w-4xl flex-col gap-6 px-4 md:px-6">
      <div>
        <h1 className="text-[22px] font-semibold leading-[1.2] text-foreground">Seus dados</h1>
        <p className="mt-1 text-[16px] leading-[1.5] text-muted-foreground">
          Não é necessário criar conta.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome completo</Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            {...register("name")}
            aria-invalid={!!errors.name}
          />
          {errors.name && (
            <span className="text-[13px] leading-[1.3] text-destructive">{errors.name.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            {...register("email")}
            aria-invalid={!!errors.email}
          />
          {errors.email && (
            <span className="text-[13px] leading-[1.3] text-destructive">{errors.email.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Telefone</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...register("phone")}
            aria-invalid={!!errors.phone}
          />
          {errors.phone && (
            <span className="text-[13px] leading-[1.3] text-destructive">{errors.phone.message}</span>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center border-t border-border bg-background px-4 pb-[env(safe-area-inset-bottom)] lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:px-0 lg:pb-0">
        <Button type="submit" className="h-11 w-full bg-[var(--color-cta)] text-white hover:bg-[var(--color-cta)]/90">
          Continuar
        </Button>
      </div>
    </form>
  );
}
