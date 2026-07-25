"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { variantSchema, type VariantInput } from "@/lib/validations/product";
import { createVariant, updateVariant, deleteVariant } from "@/server/products/variants";
import { isLowStock } from "@/lib/stock";
import { formatMoneyBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type Variant = {
  id: string;
  productId: string;
  size: string | null;
  color: string | null;
  sku: string;
  priceCents: number | null;
  stock: number;
  lowStockThreshold: number;
};

interface VariantTableProps {
  productId: string;
  variants: Variant[];
}

interface VariantFormDialogProps {
  productId: string;
  variant?: Variant;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

function VariantFormDialog({
  productId,
  variant,
  open,
  onOpenChange,
  onSaved,
}: VariantFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VariantInput>({
    resolver: zodResolver(variantSchema),
    values: {
      size: variant?.size ?? "",
      color: variant?.color ?? "",
      sku: variant?.sku ?? "",
      priceCents: variant?.priceCents ?? null,
      stock: variant?.stock ?? 0,
      lowStockThreshold: variant?.lowStockThreshold ?? 5,
    },
  });

  async function onSubmit(data: VariantInput) {
    setIsSubmitting(true);
    try {
      if (variant) {
        await updateVariant(variant.id, data);
      } else {
        await createVariant(productId, data);
      }
      toast.success("Variação salva com sucesso");
      reset();
      onOpenChange(false);
      onSaved();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar a variação. Verifique sua conexão e tente novamente.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{variant ? "Editar variação" : "Adicionar variação"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-size">Tamanho</Label>
              <Input id="v-size" {...register("size")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-color">Cor</Label>
              <Input id="v-color" {...register("color")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-sku">SKU</Label>
              <Input id="v-sku" {...register("sku")} />
              {errors.sku && (
                <span className="text-[12px] text-destructive">{errors.sku.message}</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-price">Preço (opcional)</Label>
              <Input
                id="v-price"
                type="number"
                step="0.01"
                {...register("priceCents", { valueAsNumber: true })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-stock">Estoque</Label>
              <Input
                id="v-stock"
                type="number"
                {...register("stock", { valueAsNumber: true })}
              />
              {errors.stock && (
                <span className="text-[12px] text-destructive">{errors.stock.message}</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-threshold">Estoque mínimo</Label>
              <Input
                id="v-threshold"
                type="number"
                {...register("lowStockThreshold", { valueAsNumber: true })}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline">Cancelar</Button>} />
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            >
              Adicionar variação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function VariantTable({ productId, variants }: VariantTableProps) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<Variant | null>(null);
  const [deletingVariant, setDeletingVariant] = useState<Variant | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function handleSaved() {
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deletingVariant) return;
    setIsDeleting(true);
    try {
      await deleteVariant(deletingVariant.id);
      toast.success("Variação excluída com sucesso");
      router.refresh();
    } catch {
      toast.error("Não foi possível excluir a variação. Verifique sua conexão e tente novamente.");
    } finally {
      setIsDeleting(false);
      setDeletingVariant(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button
          type="button"
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          onClick={() => setAddOpen(true)}
        >
          Adicionar variação
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)]">
        <Table>
          <TableHeader className="bg-[var(--muted)]">
            <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
              <TableHead>Tamanho</TableHead>
              <TableHead>Cor</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead className="text-right">Preço</TableHead>
              <TableHead className="text-right">Estoque</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-[14px] text-[var(--muted-foreground)]">
                  Nenhuma variação cadastrada
                </TableCell>
              </TableRow>
            ) : (
              variants.map((variant) => (
                <TableRow key={variant.id} className="h-10">
                  <TableCell className="py-2 text-[14px]">{variant.size ?? "—"}</TableCell>
                  <TableCell className="py-2 text-[14px]">{variant.color ?? "—"}</TableCell>
                  <TableCell className="py-2 text-[14px]">{variant.sku}</TableCell>
                  <TableCell className="py-2 text-right text-[14px] tabular-nums">
                    {variant.priceCents != null ? formatMoneyBRL(variant.priceCents) : "—"}
                  </TableCell>
                  <TableCell className="py-2 text-right text-[14px] tabular-nums">
                    <span className="inline-flex items-center gap-2">
                      {variant.stock}
                      {isLowStock(variant) && (
                        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">
                          Estoque baixo
                        </Badge>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="py-2">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        aria-label="Editar variação"
                        onClick={() => setEditingVariant(variant)}
                        className="flex size-11 items-center justify-center rounded-md hover:bg-[var(--muted)]"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Excluir variação"
                        onClick={() => setDeletingVariant(variant)}
                        className="flex size-11 items-center justify-center rounded-md text-destructive hover:bg-[var(--muted)]"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <VariantFormDialog
        productId={productId}
        open={addOpen}
        onOpenChange={setAddOpen}
        onSaved={handleSaved}
      />

      {editingVariant && (
        <VariantFormDialog
          productId={productId}
          variant={editingVariant}
          open={!!editingVariant}
          onOpenChange={(open) => !open && setEditingVariant(null)}
          onSaved={() => {
            setEditingVariant(null);
            handleSaved();
          }}
        />
      )}

      <Dialog open={!!deletingVariant} onOpenChange={(open) => !open && setDeletingVariant(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir variação?</DialogTitle>
            <DialogDescription>
              O estoque desta variação será perdido permanentemente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline">Cancelar</Button>} />
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              Excluir variação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
