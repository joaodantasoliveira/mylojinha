import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { ProductForm } from "@/components/admin/product-form";
import { VariantTable } from "@/components/admin/variant-table";

export default async function EditarProdutoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        variants: { orderBy: { createdAt: "asc" } },
        categories: { include: { category: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Editar produto
      </h1>
      <ProductForm mode="edit" product={product} categories={categories} />

      <div className="flex flex-col gap-3">
        <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Variações
        </h2>
        <VariantTable productId={product.id} variants={product.variants} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Imagens
        </h2>
        <div>{/* wired in plan 02-04 */}</div>
      </div>
    </div>
  );
}
