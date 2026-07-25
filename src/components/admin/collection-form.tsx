"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { collectionSchema, type CollectionInput } from "@/lib/validations/catalog";
import {
  createCollection,
  updateCollection,
  deleteCollection,
} from "@/server/catalog/collections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type ProductOption = { id: string; title: string };

type EditableCollection = {
  id: string;
  name: string;
  description: string | null;
  products: { productId: string }[];
};

interface CollectionFormProps {
  mode: "create" | "edit";
  collection?: EditableCollection;
  products: ProductOption[];
}

export function CollectionForm({ mode, collection, products }: CollectionFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CollectionInput>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      name: collection?.name ?? "",
      description: collection?.description ?? "",
      productIds: collection?.products.map((p) => p.productId) ?? [],
    },
  });

  async function onSubmit(data: CollectionInput) {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        await createCollection(data);
        toast.success("Coleção salva com sucesso");
        router.push("/admin/colecoes");
      } else if (collection) {
        await updateCollection(collection.id, data);
        toast.success("Coleção salva com sucesso");
        router.push("/admin/colecoes");
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar a coleção. Verifique sua conexão e tente novamente.";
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
    if (!collection) return;
    setIsDeleting(true);
    try {
      await deleteCollection(collection.id);
      toast.success("Coleção excluída com sucesso");
      router.push("/admin/colecoes");
    } catch {
      toast.error("Não foi possível excluir a coleção. Verifique sua conexão e tente novamente.");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" {...register("name")} />
          {errors.name && (
            <span className="text-[12px] text-destructive">{errors.name.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="description">Descrição (opcional)</Label>
          <Textarea id="description" {...register("description")} />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label>Produtos</Label>
          <div className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border border-input p-2">
            {products.length === 0 ? (
              <span className="text-[12px] text-[var(--muted-foreground)]">
                Nenhum produto cadastrado
              </span>
            ) : (
              products.map((product) => (
                <label key={product.id} className="flex items-center gap-2 text-[14px]">
                  <input type="checkbox" value={product.id} {...register("productIds")} />
                  {product.title}
                </label>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div>
          {mode === "edit" && collection && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Button type="button" variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                Excluir coleção
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Excluir coleção?</DialogTitle>
                  <DialogDescription>
                    Produtos associados não serão excluídos, apenas desvinculados desta
                    coleção.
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
                    Excluir coleção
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
            render={<Link href="/admin/colecoes">Cancelar</Link>}
          />
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            Criar coleção
          </Button>
        </div>
      </div>
    </form>
  );
}
