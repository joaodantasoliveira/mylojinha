import { prisma } from "@/server/db/prisma";
import { CategoryForm } from "@/components/admin/category-form";

export default async function NovaCategoriaPage() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, parentId: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Nova categoria
      </h1>
      <CategoryForm mode="create" categories={categories} />
    </div>
  );
}
