import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { CollectionForm } from "@/components/admin/collection-form";

export default async function EditarColecaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [collection, products] = await Promise.all([
    prisma.collection.findUnique({
      where: { id },
      include: { products: { select: { productId: true } } },
    }),
    prisma.product.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  if (!collection) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Editar coleção
      </h1>
      <CollectionForm mode="edit" collection={collection} products={products} />
    </div>
  );
}
