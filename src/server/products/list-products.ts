import "server-only";
import { prisma } from "@/server/db/prisma";

export async function listProducts() {
  return prisma.product.findMany({
    include: {
      variants: true,
      categories: { include: { category: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}
