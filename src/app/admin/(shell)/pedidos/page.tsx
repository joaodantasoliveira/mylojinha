import Link from "next/link";
import { listOrders } from "@/server/orders/list-orders";
import { formatMoneyBRL } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_LABEL: Record<string, string> = {
  awaiting_payment: "Aguardando pagamento",
  paid: "Pago",
  processing: "Em separação",
  shipped: "Enviado",
  delivered: "Entregue",
  cancelled: "Cancelado",
  charged_back: "Estornado",
};

const STATUS_CLASS: Record<string, string> = {
  awaiting_payment: "bg-amber-100 text-amber-700 hover:bg-amber-100",
  paid: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  processing: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  shipped: "bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--muted)]",
  delivered: "bg-green-100 text-green-700 hover:bg-green-100",
  cancelled: "bg-red-100 text-red-700 hover:bg-red-100",
  charged_back: "bg-red-100 text-red-700 hover:bg-red-100",
};

function StatusPill({ status }: { status: string }) {
  return (
    <Badge className={STATUS_CLASS[status] ?? "bg-[var(--muted)]"}>
      {STATUS_LABEL[status] ?? status}
    </Badge>
  );
}

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  const { customerId } = await searchParams;
  const allOrders = await listOrders();
  const orders = customerId
    ? allOrders.filter((order) => order.customerId === customerId)
    : allOrders;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Pedidos
        </h1>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhum pedido recebido ainda
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Os pedidos aparecerão aqui assim que a loja começar a vender.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Nº do pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const customerLabel =
                  order.customer?.name ??
                  order.customer?.email ??
                  order.guestName ??
                  order.guestEmail ??
                  "—";
                return (
                  <TableRow
                    key={order.id}
                    className="h-10 cursor-pointer hover:bg-[var(--muted)]"
                  >
                    <TableCell className="py-2">
                      <Link
                        href={`/admin/pedidos/${order.id}`}
                        className="text-[14px] font-medium text-[var(--foreground)] hover:underline"
                      >
                        #{order.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                      {customerLabel}
                    </TableCell>
                    <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                      {order.createdAt.toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell className="py-2 text-right text-[14px] tabular-nums">
                      {formatMoneyBRL(order.totalCents)}
                    </TableCell>
                    <TableCell className="py-2">
                      <StatusPill status={order.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
