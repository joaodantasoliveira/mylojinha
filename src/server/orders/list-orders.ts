import "server-only";
import { prisma } from "@/server/db/prisma";

export async function listOrders() {
  return prisma.order.findMany({
    include: { customer: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: { customer: true, items: true, payments: true },
  });
}
