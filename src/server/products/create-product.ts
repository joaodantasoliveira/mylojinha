"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { productSchema, type ProductInput } from "@/lib/validations/product";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || "produto";
  let candidate = base;
  let attempt = 0;
  while (await prisma.product.findUnique({ where: { slug: candidate } })) {
    attempt += 1;
    candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (attempt > 10) break; // extremely unlikely, safety valve
  }
  return candidate;
}

export async function createProduct(input: ProductInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = productSchema.parse(input);
  const slug = await uniqueSlug(data.title);

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        title: data.title,
        slug,
        description: data.description ?? null,
        basePriceCents: data.basePriceCents,
        compareAtPriceCents: data.compareAtPriceCents ?? null,
        sku: data.sku ?? null,
        status: data.status,
      },
    });

    if (data.categoryIds.length > 0) {
      await tx.productCategory.createMany({
        data: data.categoryIds.map((categoryId) => ({
          productId: created.id,
          categoryId,
        })),
      });
    }

    return created;
  });

  revalidatePath("/admin/produtos");

  return product;
}
