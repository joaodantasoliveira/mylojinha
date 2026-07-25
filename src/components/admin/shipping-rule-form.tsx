"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  shippingRuleSchema,
  type ShippingRuleInput,
} from "@/lib/validations/shipping";
import {
  createShippingRule,
  updateShippingRule,
  deleteShippingRule,
} from "@/server/shipping/shipping-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type EditableShippingRule = {
  id: string;
  label: string;
  cepRangeStart: string;
  cepRangeEnd: string;
  priceCents: number;
  estimatedDays: number | null;
  freeShippingThresholdCents: number | null;
  isActive: boolean;
};

interface ShippingRuleFormProps {
  mode: "create" | "edit";
  rule?: EditableShippingRule;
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

export function ShippingRuleForm({ mode, rule }: ShippingRuleFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [priceInput, setPriceInput] = useState(centsToReaisInput(rule?.priceCents ?? 0));
  const [freeThresholdInput, setFreeThresholdInput] = useState(
    centsToReaisInput(rule?.freeShippingThresholdCents),
  );

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ShippingRuleInput>({
    resolver: zodResolver(shippingRuleSchema),
    defaultValues: {
      label: rule?.label ?? "",
      cepRangeStart: rule?.cepRangeStart ?? "",
      cepRangeEnd: rule?.cepRangeEnd ?? "",
      priceCents: rule?.priceCents ?? 0,
      estimatedDays: rule?.estimatedDays ?? null,
      freeShippingThresholdCents: rule?.freeShippingThresholdCents ?? null,
      isActive: rule?.isActive ?? true,
    },
  });

  async function onSubmit(data: ShippingRuleInput) {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        const created = await createShippingRule(data);
        toast.success("Regra de frete salva com sucesso");
        router.push(`/admin/frete/${created.id}`);
      } else if (rule) {
        await updateShippingRule(rule.id, data);
        toast.success("Regra de frete salva com sucesso");
        router.refresh();
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar a regra de frete. Verifique sua conexão e tente novamente.";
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
    if (!rule) return;
    setIsDeleting(true);
    try {
      await deleteShippingRule(rule.id);
      toast.success("Regra de frete excluída com sucesso");
      router.push("/admin/frete");
    } catch {
      toast.error(
        "Não foi possível excluir a regra de frete. Verifique sua conexão e tente novamente.",
      );
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="label">Região</Label>
          <Input id="label" {...register("label")} />
          {errors.label && (
            <span className="text-[12px] text-destructive">{errors.label.message}</span>
          )}
        </div>

        <div />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cepRangeStart">CEP inicial</Label>
          <Input
            id="cepRangeStart"
            inputMode="numeric"
            maxLength={8}
            placeholder="00000000"
            {...register("cepRangeStart")}
          />
          {errors.cepRangeStart && (
            <span className="text-[12px] text-destructive">
              {errors.cepRangeStart.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cepRangeEnd">CEP final</Label>
          <Input
            id="cepRangeEnd"
            inputMode="numeric"
            maxLength={8}
            placeholder="99999999"
            {...register("cepRangeEnd")}
          />
          {errors.cepRangeEnd && (
            <span className="text-[12px] text-destructive">{errors.cepRangeEnd.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priceCents">Preço</Label>
          <Input
            id="priceCents"
            inputMode="decimal"
            placeholder="0,00"
            value={priceInput}
            onChange={(event) => {
              setPriceInput(event.target.value);
              setValue("priceCents", reaisInputToCents(event.target.value) ?? 0, {
                shouldDirty: true,
              });
            }}
          />
          {errors.priceCents && (
            <span className="text-[12px] text-destructive">{errors.priceCents.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="estimatedDays">Prazo estimado (dias, opcional)</Label>
          <Input
            id="estimatedDays"
            type="number"
            min={1}
            {...register("estimatedDays", {
              setValueAs: (v) => (v === "" ? null : Number(v)),
            })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="freeShippingThresholdCents">Frete grátis acima de (opcional)</Label>
          <Input
            id="freeShippingThresholdCents"
            inputMode="decimal"
            placeholder="0,00"
            value={freeThresholdInput}
            onChange={(event) => {
              setFreeThresholdInput(event.target.value);
              setValue("freeShippingThresholdCents", reaisInputToCents(event.target.value), {
                shouldDirty: true,
              });
            }}
          />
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
          {mode === "edit" && rule && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Button type="button" variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                Excluir regra de frete
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Excluir regra de frete?</DialogTitle>
                  <DialogDescription>
                    Esta ação não pode ser desfeita. Pedidos já calculados não serão
                    afetados.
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
                    Excluir regra de frete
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
            render={<Link href="/admin/frete">Cancelar</Link>}
          />
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            Salvar regra de frete
          </Button>
        </div>
      </div>
    </form>
  );
}
