"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarIcon } from "lucide-react";
import { couponSchema, type CouponInput } from "@/lib/validations/coupon";
import { createCoupon, updateCoupon, deleteCoupon } from "@/server/coupons/coupons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type CouponType = "percent" | "fixed" | "free_shipping";

const TYPE_OPTIONS: { value: CouponType; label: string }[] = [
  { value: "percent", label: "Percentual (%)" },
  { value: "fixed", label: "Valor fixo" },
  { value: "free_shipping", label: "Frete grátis" },
];

type EditableCoupon = {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrderCents: number | null;
  maxUses: number | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
};

interface CouponFormProps {
  mode: "create" | "edit";
  coupon?: EditableCoupon;
}

function centsToReaisInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

function reaisInputToCents(value: string): number | null {
  const normalized = value.replace(/\./g, "").replace(",", ".").trim();
  if (normalized === "") return null;
  const reais = Number.parseFloat(normalized);
  if (Number.isNaN(reais)) return null;
  return Math.round(reais * 100);
}

export function CouponForm({ mode, coupon }: CouponFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [minOrderInput, setMinOrderInput] = useState(
    centsToReaisInput(coupon?.minOrderCents),
  );
  const [fixedValueInput, setFixedValueInput] = useState(
    coupon?.type === "fixed" ? centsToReaisInput(coupon.value) : "",
  );

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CouponInput>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: coupon?.code ?? "",
      type: coupon?.type ?? "percent",
      value: coupon?.value ?? 0,
      minOrderCents: coupon?.minOrderCents ?? null,
      maxUses: coupon?.maxUses ?? null,
      startsAt: coupon?.startsAt ?? null,
      expiresAt: coupon?.expiresAt ?? null,
      isActive: coupon?.isActive ?? true,
    },
  });

  const type = watch("type");

  async function onSubmit(data: CouponInput) {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        const created = await createCoupon(data);
        toast.success("Cupom salvo com sucesso");
        router.push(`/admin/cupons/${created.id}`);
      } else if (coupon) {
        await updateCoupon(coupon.id, data);
        toast.success("Cupom salvo com sucesso");
        router.refresh();
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar o cupom. Verifique sua conexão e tente novamente.";
      toast.error(message, {
        action: {
          label: "Tentar novamente",
          onClick: () => handleSubmit(onSubmit)(),
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!coupon) return;
    setIsDeleting(true);
    try {
      await deleteCoupon(coupon.id);
      toast.success("Cupom excluído com sucesso");
      router.push("/admin/cupons");
    } catch {
      toast.error("Não foi possível excluir o cupom. Verifique sua conexão e tente novamente.");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="code">Código</Label>
          <Input
            id="code"
            {...register("code")}
            onChange={(event) =>
              setValue("code", event.target.value.toUpperCase(), { shouldDirty: true })
            }
            style={{ textTransform: "uppercase" }}
          />
          {errors.code && (
            <span className="text-[12px] text-destructive">{errors.code.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="type">Tipo</Label>
          <select
            id="type"
            {...register("type")}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {type === "percent" && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="value">Valor (%)</Label>
            <Input
              id="value"
              type="number"
              min={1}
              max={100}
              {...register("value", { valueAsNumber: true })}
            />
            {errors.value && (
              <span className="text-[12px] text-destructive">{errors.value.message}</span>
            )}
          </div>
        )}

        {type === "fixed" && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="value">Valor (R$)</Label>
            <Input
              id="value"
              inputMode="decimal"
              placeholder="0,00"
              value={fixedValueInput}
              onChange={(event) => {
                setFixedValueInput(event.target.value);
                setValue("value", reaisInputToCents(event.target.value) ?? 0, {
                  shouldDirty: true,
                });
              }}
            />
            {errors.value && (
              <span className="text-[12px] text-destructive">{errors.value.message}</span>
            )}
          </div>
        )}

        {type === "free_shipping" && (
          <input type="hidden" {...register("value", { valueAsNumber: true })} value={0} />
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="minOrderCents">Valor mínimo do pedido (opcional)</Label>
          <Input
            id="minOrderCents"
            inputMode="decimal"
            placeholder="0,00"
            value={minOrderInput}
            onChange={(event) => {
              setMinOrderInput(event.target.value);
              setValue("minOrderCents", reaisInputToCents(event.target.value), {
                shouldDirty: true,
              });
            }}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="maxUses">Limite de usos (opcional)</Label>
          <Input
            id="maxUses"
            type="number"
            min={1}
            {...register("maxUses", {
              setValueAs: (v) => (v === "" ? null : Number(v)),
            })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Início da validade (opcional)</Label>
          <Controller
            control={control}
            name="startsAt"
            render={({ field }) => (
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 size-4" />
                      {field.value ? field.value.toLocaleDateString("pt-BR") : "Selecionar data"}
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={field.value ?? undefined}
                    onSelect={(date) => field.onChange(date ?? null)}
                  />
                </PopoverContent>
              </Popover>
            )}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Fim da validade (opcional)</Label>
          <Controller
            control={control}
            name="expiresAt"
            render={({ field }) => (
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 size-4" />
                      {field.value ? field.value.toLocaleDateString("pt-BR") : "Selecionar data"}
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={field.value ?? undefined}
                    onSelect={(date) => field.onChange(date ?? null)}
                  />
                </PopoverContent>
              </Popover>
            )}
          />
          {errors.expiresAt && (
            <span className="text-[12px] text-destructive">{errors.expiresAt.message}</span>
          )}
        </div>

        <div className="flex items-center gap-2 pt-6">
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} id="isActive" />
            )}
          />
          <Label htmlFor="isActive">Ativo</Label>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div>
          {mode === "edit" && coupon && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Button type="button" variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                Excluir cupom
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Excluir cupom?</DialogTitle>
                  <DialogDescription>
                    Pedidos que já usaram este cupom não serão afetados. O cupom deixará de
                    funcionar imediatamente.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button type="button" variant="outline">Cancelar</Button>} />
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={handleDelete}
                  >
                    Excluir cupom
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            render={<Link href="/admin/cupons">Cancelar</Link>}
          />
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            Criar cupom
          </Button>
        </div>
      </div>
    </form>
  );
}
