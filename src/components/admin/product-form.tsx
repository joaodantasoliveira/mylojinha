"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { productSchema, type ProductInput } from "@/lib/validations/product";
import { createProduct } from "@/server/products/create-product";
import { updateProduct } from "@/server/products/update-product";
import { deleteProduct } from "@/server/products/delete-product";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type CategoryOption = { id: string; name: string };

type EditableProduct = {
  id: string;
  title: string;
  description: string | null;
  basePriceCents: number;
  compareAtPriceCents: number | null;
  sku: string | null;
  status: "draft" | "active" | "archived";
  categories: { categoryId: string }[];
};

interface ProductFormProps {
  mode: "create" | "edit";
  product?: EditableProduct;
  categories: CategoryOption[];
}

const STATUS_OPTIONS: { value: "draft" | "active" | "archived"; label: string }[] = [
  { value: "draft", label: "Rascunho" },
  { value: "active", label: "Ativo" },
  { value: "archived", label: "Esgotado" },
];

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

export function ProductForm({ mode, product, categories }: ProductFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [basePriceInput, setBasePriceInput] = useState(
    centsToReaisInput(product?.basePriceCents),
  );
  const [compareAtPriceInput, setCompareAtPriceInput] = useState(
    centsToReaisInput(product?.compareAtPriceCents),
  );

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      title: product?.title ?? "",
      description: product?.description ?? "",
      basePriceCents: product?.basePriceCents ?? 0,
      compareAtPriceCents: product?.compareAtPriceCents ?? null,
      sku: product?.sku ?? "",
      status: product?.status ?? "draft",
      categoryIds: product?.categories.map((c) => c.categoryId) ?? [],
    },
  });

  // Unsaved-changes guard on navigation away (per UI-SPEC Forms convention).
  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (isDirty) {
        event.preventDefault();
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function handleCancelNavigation(event: React.MouseEvent) {
    if (isDirty && !window.confirm("Descartar alterações não salvas?")) {
      event.preventDefault();
    }
  }

  async function onSubmit(data: ProductInput) {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        const created = await createProduct(data);
        toast.success("Produto salvo com sucesso");
        router.push(`/admin/produtos/${created.id}`);
      } else if (product) {
        await updateProduct(product.id, data);
        toast.success("Produto salvo com sucesso");
        router.refresh();
      }
    } catch {
      toast.error("Não foi possível salvar o produto. Verifique sua conexão e tente novamente.", {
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
    if (!product) return;
    setIsDeleting(true);
    try {
      await deleteProduct(product.id);
      toast.success("Produto excluído com sucesso");
      router.push("/admin/produtos");
    } catch {
      toast.error("Não foi possível excluir o produto. Verifique sua conexão e tente novamente.");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="title">Título</Label>
          <Input id="title" {...register("title")} />
          {errors.title && (
            <span className="text-[12px] text-destructive">{errors.title.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" {...register("sku")} />
          {errors.sku && (
            <span className="text-[12px] text-destructive">{errors.sku.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="basePriceCents">Preço</Label>
          <Input
            id="basePriceCents"
            inputMode="decimal"
            placeholder="0,00"
            value={basePriceInput}
            onChange={(event) => {
              setBasePriceInput(event.target.value);
              setValue("basePriceCents", reaisInputToCents(event.target.value) ?? 0, {
                shouldDirty: true,
              });
            }}
          />
          {errors.basePriceCents && (
            <span className="text-[12px] text-destructive">
              {errors.basePriceCents.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="compareAtPriceCents">Preço promocional</Label>
          <Input
            id="compareAtPriceCents"
            inputMode="decimal"
            placeholder="0,00"
            value={compareAtPriceInput}
            onChange={(event) => {
              setCompareAtPriceInput(event.target.value);
              setValue("compareAtPriceCents", reaisInputToCents(event.target.value), {
                shouldDirty: true,
              });
            }}
          />
          {errors.compareAtPriceCents && (
            <span className="text-[12px] text-destructive">
              {errors.compareAtPriceCents.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            {...register("status")}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Categoria</Label>
          <div className="flex max-h-32 flex-col gap-1 overflow-y-auto rounded-lg border border-input p-2">
            {categories.length === 0 ? (
              <span className="text-[12px] text-[var(--muted-foreground)]">
                Nenhuma categoria cadastrada
              </span>
            ) : (
              categories.map((category) => (
                <label
                  key={category.id}
                  className="flex items-center gap-2 text-[14px]"
                >
                  <input
                    type="checkbox"
                    value={category.id}
                    {...register("categoryIds")}
                  />
                  {category.name}
                </label>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Descrição</Label>
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <RichTextEditor value={field.value ?? ""} onChange={field.onChange} />
          )}
        />
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div>
          {mode === "edit" && product && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Button type="button" variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                Excluir produto
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Excluir produto?</DialogTitle>
                  <DialogDescription>
                    Esta ação não pode ser desfeita. O produto, suas variações e imagens
                    serão removidos permanentemente.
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
                    Excluir produto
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
            onClick={handleCancelNavigation}
            render={<Link href="/admin/produtos">Cancelar</Link>}
          />
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            Salvar produto
          </Button>
        </div>
      </div>
    </form>
  );
}
