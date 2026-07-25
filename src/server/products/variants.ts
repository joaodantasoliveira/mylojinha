import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { variantSchema, type VariantInput } from "@/lib/validations/product";

/**
 * Single source of truth for the low-stock comparison. Both the variant
 * table UI (this plan) and the dashboard's "N produtos com estoque baixo"
 * count (plan 02-08) must import this instead of reimplementing the
 * comparison.
 */
export function isLowStock(variant: { stock: number; lowStockThreshold: number }): boolean {
  return variant.stock <= variant.lowStockThreshold;
}

async function assertNoDuplicateVariant(
  productId: string,
  size: string | null | undefined,
  color: string | null | undefined,
  excludeVariantId?: string,
) {
  const existing = await prisma.productVariant.findFirst({
    where: {
      productId,
      size: size ?? null,
      color: color ?? null,
      ...(excludeVariantId ? { id: { not: excludeVariantId } } : {}),
    },
  });
  if (existing) {
    throw new Error("Já existe uma variação com este tamanho/cor");
  }
}

export async function createVariant(productId: string, input: VariantInput) {
  "use server";
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = variantSchema.parse(input);
  await assertNoDuplicateVariant(productId, data.size, data.color);

  const variant = await prisma.productVariant.create({
    data: {
      productId,
      size: data.size ?? null,
      color: data.color ?? null,
      sku: data.sku,
      priceCents: data.priceCents ?? null,
      stock: data.stock,
      lowStockThreshold: data.lowStockThreshold,
    },
  });

  revalidatePath(`/admin/produtos/${productId}`);

  return variant;
}

export async function updateVariant(variantId: string, input: VariantInput) {
  "use server";
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = variantSchema.parse(input);

  const existingVariant = await prisma.productVariant.findUniqueOrThrow({
    where: { id: variantId },
  });

  await assertNoDuplicateVariant(existingVariant.productId, data.size, data.color, variantId);

  const variant = await prisma.productVariant.update({
    where: { id: variantId },
    data: {
      size: data.size ?? null,
      color: data.color ?? null,
      sku: data.sku,
      priceCents: data.priceCents ?? null,
      stock: data.stock,
      lowStockThreshold: data.lowStockThreshold,
    },
  });

  revalidatePath(`/admin/produtos/${existingVariant.productId}`);

  return variant;
}

export async function deleteVariant(variantId: string) {
  "use server";
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const existingVariant = await prisma.productVariant.findUniqueOrThrow({
    where: { id: variantId },
  });

  await prisma.productVariant.delete({ where: { id: variantId } });

  revalidatePath(`/admin/produtos/${existingVariant.productId}`);
}
