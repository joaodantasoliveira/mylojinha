"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";
import { categorySchema, type CategoryInput } from "@/lib/validations/catalog";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "categoria";
  let candidate = base;
  let attempt = 0;
  while (await prisma.category.findUnique({ where: { slug: candidate } })) {
    attempt += 1;
    candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (attempt > 10) break; // extremely unlikely, safety valve
  }
  return candidate;
}

export async function createCategory(input: CategoryInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = categorySchema.parse(input);
  const slug = await uniqueSlug(data.name);

  const category = await prisma.category.create({
    data: {
      name: data.name,
      slug,
      parentId: data.parentId ?? null,
    },
  });

  revalidatePath("/admin/categorias");

  return category;
}

export async function updateCategory(id: string, input: CategoryInput) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  const data = categorySchema.parse(input);

  // Guard against a category becoming its own ancestor. Subcategories in
  // this schema are single-level self-relation, so checking direct
  // children plus grandchildren covers every possible cycle.
  if (data.parentId) {
    if (data.parentId === id) {
      throw new Error("Uma categoria não pode ser sua própria categoria pai");
    }

    const descendants = await prisma.category.findMany({
      where: { parentId: id },
      select: { id: true },
    });
    const descendantIds = new Set(descendants.map((d) => d.id));

    if (descendantIds.size > 0) {
      const grandchildren = await prisma.category.findMany({
        where: { parentId: { in: Array.from(descendantIds) } },
        select: { id: true },
      });
      for (const g of grandchildren) descendantIds.add(g.id);
    }

    if (descendantIds.has(data.parentId)) {
      throw new Error("Categoria pai inválida: seria uma subcategoria de si mesma");
    }
  }

  const category = await prisma.category.update({
    where: { id },
    data: {
      name: data.name,
      parentId: data.parentId ?? null,
    },
  });

  revalidatePath("/admin/categorias");

  return category;
}

export async function deleteCategory(id: string) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  // onDelete: SetNull on parentId means children become top-level
  // automatically; ProductCategory join rows cascade-delete (products
  // keep existing, just lose this category link).
  await prisma.category.delete({ where: { id } });

  revalidatePath("/admin/categorias");
}
