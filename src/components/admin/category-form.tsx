"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { categorySchema, type CategoryInput } from "@/lib/validations/catalog";
import { createCategory, updateCategory, deleteCategory } from "@/server/catalog/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

type CategoryOption = {
  id: string;
  name: string;
  parentId: string | null;
};

type EditableCategory = {
  id: string;
  name: string;
  parentId: string | null;
};

interface CategoryFormProps {
  mode: "create" | "edit";
  category?: EditableCategory;
  categories: CategoryOption[];
}

export function CategoryForm({ mode, category, categories }: CategoryFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      parentId: category?.parentId ?? null,
    },
  });

  // Hide the category being edited and its own descendants from the parent
  // selector as a UX nicety — the descendant-cycle guard is server-enforced
  // in createCategory/updateCategory regardless.
  const excludedIds = new Set<string>();
  if (category) {
    excludedIds.add(category.id);
    const directChildren = categories.filter((c) => c.parentId === category.id);
    for (const child of directChildren) excludedIds.add(child.id);
  }
  const parentOptions = categories.filter((c) => !excludedIds.has(c.id));

  async function onSubmit(data: CategoryInput) {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        await createCategory(data);
        toast.success("Categoria salva com sucesso");
        router.push("/admin/categorias");
      } else if (category) {
        await updateCategory(category.id, data);
        toast.success("Categoria salva com sucesso");
        router.push("/admin/categorias");
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível salvar a categoria. Verifique sua conexão e tente novamente.";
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
    if (!category) return;
    setIsDeleting(true);
    try {
      await deleteCategory(category.id);
      toast.success("Categoria excluída com sucesso");
      router.push("/admin/categorias");
    } catch {
      toast.error("Não foi possível excluir a categoria. Verifique sua conexão e tente novamente.");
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

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="parentId">Categoria pai (opcional)</Label>
          <select
            id="parentId"
            {...register("parentId")}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Nenhuma (categoria principal)</option>
            {parentOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div>
          {mode === "edit" && category && (
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <Button type="button" variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                Excluir categoria
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Excluir categoria?</DialogTitle>
                  <DialogDescription>
                    Produtos associados não serão excluídos, apenas desvinculados desta
                    categoria.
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
                    Excluir categoria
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
            render={<Link href="/admin/categorias">Cancelar</Link>}
          />
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          >
            {mode === "create" ? "Criar categoria" : "Salvar categoria"}
          </Button>
        </div>
      </div>
    </form>
  );
}
