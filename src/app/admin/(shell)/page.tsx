import { getDashboardMetrics } from "@/server/dashboard/metrics";
import { formatMoneyBRL } from "@/lib/format";

export default async function AdminDashboardPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Dashboard
      </h1>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Primary focal metric — Display-size, sole use of accent blue-600 on this screen */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6">
          <p className="text-[12px] font-semibold leading-[1.2] text-[var(--muted-foreground)]">
            Vendas hoje
          </p>
          <p className="mt-2 text-[24px] font-semibold leading-[1.2] text-[#2563eb]">
            {formatMoneyBRL(metrics.salesTodayCents)}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6">
          <p className="text-[12px] font-semibold leading-[1.2] text-[var(--muted-foreground)]">
            Vendas do mês
          </p>
          <p className="mt-2 text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            {formatMoneyBRL(metrics.salesMonthCents)}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6">
          <p className="text-[12px] font-semibold leading-[1.2] text-[var(--muted-foreground)]">
            Ticket médio
          </p>
          <p className="mt-2 text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            {formatMoneyBRL(metrics.averageOrderValueCents)}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6">
          <p className="text-[12px] font-semibold leading-[1.2] text-[var(--muted-foreground)]">
            Pedidos pendentes
          </p>
          <p className="mt-2 text-[18px] font-semibold leading-[1.2] text-[#f59e0b]">
            {metrics.pendingOrdersCount}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6">
          <p className="text-[12px] font-semibold leading-[1.2] text-[var(--muted-foreground)]">
            Produtos com estoque baixo
          </p>
          <p className="mt-2 text-[18px] font-semibold leading-[1.2] text-[#f59e0b]">
            {metrics.lowStockCount}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Produtos mais vendidos
        </h2>
        {metrics.topProducts.length === 0 ? (
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Nenhuma venda registrada ainda.
          </p>
        ) : (
          <ol className="flex flex-col divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
            {metrics.topProducts.map((product, index) => (
              <li
                key={product.productNameSnapshot}
                className="flex items-center justify-between px-4 py-2 text-[14px]"
              >
                <span className="text-[var(--foreground)]">
                  {index + 1}. {product.productNameSnapshot}
                </span>
                <span className="tabular-nums text-[var(--muted-foreground)]">
                  {product.unitsSold} unid.
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
