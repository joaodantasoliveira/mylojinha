import { prisma } from "@/server/db/prisma";
import { CollectionForm } from "@/components/admin/collection-form";

export default async function NovaColecaoPage() {
  const products = await prisma.product.findMany({
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Nova coleção
      </h1>
      <CollectionForm mode="create" products={products} />
    </div>
  );
}
