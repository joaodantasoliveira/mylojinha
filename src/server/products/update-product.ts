"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { productSchema, type ProductInput } from "@/lib/validations/product";

export async function updateProduct(id: string, input: ProductInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = productSchema.parse(input);

  const product = await prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description ?? null,
        basePriceCents: data.basePriceCents,
        compareAtPriceCents: data.compareAtPriceCents ?? null,
        sku: data.sku ?? null,
        status: data.status,
      },
    });

    await tx.productCategory.deleteMany({ where: { productId: id } });
    if (data.categoryIds.length > 0) {
      await tx.productCategory.createMany({
        data: data.categoryIds.map((categoryId) => ({
          productId: id,
          categoryId,
        })),
      });
    }

    return updated;
  });

  revalidatePath("/admin/produtos");
  revalidatePath(`/admin/produtos/${id}`);

  return product;
}
