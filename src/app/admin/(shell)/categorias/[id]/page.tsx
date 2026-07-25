import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { CategoryForm } from "@/components/admin/category-form";

export default async function EditarCategoriaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [category, categories] = await Promise.all([
    prisma.category.findUnique({
      where: { id },
      select: { id: true, name: true, parentId: true },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, parentId: true },
    }),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Editar categoria
      </h1>
      <CategoryForm mode="edit" category={category} categories={categories} />
    </div>
  );
}
