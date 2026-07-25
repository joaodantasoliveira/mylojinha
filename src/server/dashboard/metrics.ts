import "server-only";
import { startOfDay, startOfMonth } from "date-fns";
import { prisma } from "@/server/db/prisma";
import { isLowStock } from "@/lib/stock";

export type DashboardTopProduct = {
  productNameSnapshot: string;
  unitsSold: number;
};

export type DashboardMetrics = {
  salesTodayCents: number;
  salesMonthCents: number;
  averageOrderValueCents: number;
  topProducts: DashboardTopProduct[];
  pendingOrdersCount: number;
  lowStockCount: number;
};

/**
 * Aggregates dashboard metrics from Order/OrderItem/ProductVariant data.
 * Every value gracefully defaults to 0/empty when no orders exist yet
 * (expected until Phase 4 ships checkout) — no mock/hardcoded numbers.
 */
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const todayStart = startOfDay(new Date());
  const monthStart = startOfMonth(new Date());

  const [todayAgg, monthAgg, topProductsRaw, pendingOrdersCount, variants] = await Promise.all([
    prisma.order.aggregate({
      _sum: { totalCents: true },
      where: { status: { not: "cancelled" }, createdAt: { gte: todayStart } },
    }),
    prisma.order.aggregate({
      _sum: { totalCents: true },
      _count: { _all: true },
      where: { status: { not: "cancelled" }, createdAt: { gte: monthStart } },
    }),
    prisma.orderItem.groupBy({
      by: ["productNameSnapshot"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.order.count({ where: { status: "awaiting_payment" } }),
    prisma.productVariant.findMany({ select: { stock: true, lowStockThreshold: true } }),
  ]);

  const salesTodayCents = todayAgg._sum.totalCents ?? 0;
  const salesMonthCents = monthAgg._sum.totalCents ?? 0;
  const monthOrderCount = monthAgg._count._all ?? 0;
  const averageOrderValueCents =
    monthOrderCount > 0 ? Math.round(salesMonthCents / monthOrderCount) : 0;

  const topProducts: DashboardTopProduct[] = topProductsRaw.map((row) => ({
    productNameSnapshot: row.productNameSnapshot,
    unitsSold: row._sum.quantity ?? 0,
  }));

  const lowStockCount = variants.filter((variant) => isLowStock(variant)).length;

  return {
    salesTodayCents,
    salesMonthCents,
    averageOrderValueCents,
    topProducts,
    pendingOrdersCount,
    lowStockCount,
  };
}
