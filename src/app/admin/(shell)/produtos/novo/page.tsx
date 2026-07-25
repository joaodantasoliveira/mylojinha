import { prisma } from "@/server/db/prisma";
import { ProductForm } from "@/components/admin/product-form";

export default async function NovoProdutoPage() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Novo produto
      </h1>
      <ProductForm mode="create" categories={categories} />
    </div>
  );
}
