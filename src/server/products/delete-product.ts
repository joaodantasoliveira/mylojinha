"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getAdminSession } from "@/server/auth/session";

export async function deleteProduct(id: string) {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Não autorizado");
  }

  // Cascade removes variants/images/category joins per schema onDelete: Cascade
  await prisma.product.delete({ where: { id } });

  revalidatePath("/admin/produtos");
}
