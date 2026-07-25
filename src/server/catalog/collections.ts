"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { collectionSchema, type CollectionInput } from "@/lib/validations/catalog";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "colecao";
  let candidate = base;
  let attempt = 0;
  while (await prisma.collection.findUnique({ where: { slug: candidate } })) {
    attempt += 1;
    candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (attempt > 10) break; // extremely unlikely, safety valve
  }
  return candidate;
}

export async function createCollection(input: CollectionInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = collectionSchema.parse(input);
  const slug = await uniqueSlug(data.name);

  const collection = await prisma.$transaction(async (tx) => {
    const created = await tx.collection.create({
      data: {
        name: data.name,
        slug,
        description: data.description ?? null,
      },
    });

    if (data.productIds.length > 0) {
      await tx.productCollection.createMany({
        data: data.productIds.map((productId) => ({
          productId,
          collectionId: created.id,
        })),
      });
    }

    return created;
  });

  revalidatePath("/admin/colecoes");

  return collection;
}

export async function updateCollection(id: string, input: CollectionInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = collectionSchema.parse(input);

  const collection = await prisma.$transaction(async (tx) => {
    const updated = await tx.collection.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description ?? null,
      },
    });

    // Replace ProductCollection rows (delete-then-recreate), same pattern
    // as plan 02-03's product<->category joins.
    await tx.productCollection.deleteMany({ where: { collectionId: id } });
    if (data.productIds.length > 0) {
      await tx.productCollection.createMany({
        data: data.productIds.map((productId) => ({
          productId,
          collectionId: id,
        })),
      });
    }

    return updated;
  });

  revalidatePath("/admin/colecoes");

  return collection;
}

export async function deleteCollection(id: string) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  // Cascades ProductCollection join rows only, per schema — products
  // remain untouched, they just lose this collection association.
  await prisma.collection.delete({ where: { id } });

  revalidatePath("/admin/colecoes");
}
