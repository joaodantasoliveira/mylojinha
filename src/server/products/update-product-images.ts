"use server";

import { prisma } from "@/server/db/prisma";
import { revalidatePath } from "next/cache";

interface ProductImageInput {
  url: string;
  altText?: string;
  sortOrder: number;
  isCover: boolean;
}

/**
 * Persists the full, ordered set of images for a product. Delete-then-recreate
 * (inside a transaction) is intentional and simple — single-admin scope, no
 * concurrent editors — matching the read-modify-write reasoning already
 * applied to StoreSetting in ARCHITECTURE.md, scaled down for a low-concurrency
 * admin-only table.
 *
 * Guarantees exactly one isCover: true row when images are present: if none
 * are marked, the first by sortOrder becomes the cover; if multiple are
 * marked, only the lowest-sortOrder one is kept as cover.
 */
export async function updateProductImages(
  productId: string,
  images: ProductImageInput[],
) {
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);

  let coverAssigned = false;
  const normalized = sorted.map((image) => {
    let isCover = false;
    if (image.isCover && !coverAssigned) {
      isCover = true;
      coverAssigned = true;
    }
    return { ...image, isCover };
  });

  if (!coverAssigned && normalized.length > 0) {
    normalized[0].isCover = true;
  }

  await prisma.$transaction([
    prisma.productImage.deleteMany({ where: { productId } }),
    prisma.productImage.createMany({
      data: normalized.map((image) => ({
        productId,
        url: image.url,
        altText: image.altText,
        sortOrder: image.sortOrder,
        isCover: image.isCover,
      })),
    }),
  ]);

  revalidatePath(`/admin/produtos/${productId}`);
}
