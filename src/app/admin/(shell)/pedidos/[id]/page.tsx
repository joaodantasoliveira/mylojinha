import { notFound } from "next/navigation";
import { getOrderById } from "@/server/orders/list-orders";
import { formatMoneyBRL } from "@/lib/format";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de crédito",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  rejected: "Rejeitado",
  refunded: "Reembolsado",
};

type ShippingAddress = {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
};

function isShippingAddress(value: unknown): value is ShippingAddress {
  return typeof value === "object" && value !== null;
}

export default async function PedidoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await getOrderById(id);

  if (!order) {
    notFound();
  }

  const address = isShippingAddress(order.shippingAddress) ? order.shippingAddress : null;
  const payment = order.payments[0];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
        Pedido #{order.orderNumber}
      </h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Itens do pedido
        </h2>
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Produto</TableHead>
                <TableHead>Variação</TableHead>
                <TableHead className="text-right">Quantidade</TableHead>
                <TableHead className="text-right">Preço unitário</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-6 text-center text-[14px] text-[var(--muted-foreground)]"
                  >
                    Nenhum item neste pedido
                  </TableCell>
                </TableRow>
              ) : (
                order.items.map((item) => (
                  <TableRow key={item.id} className="h-10">
                    <TableCell className="py-2 text-[14px]">
                      {item.productNameSnapshot}
                    </TableCell>
                    <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                      {item.variantLabelSnapshot ?? "—"}
                    </TableCell>
                    <TableCell className="py-2 text-right text-[14px] tabular-nums">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="py-2 text-right text-[14px] tabular-nums">
                      {formatMoneyBRL(item.priceCentsSnapshot)}
                    </TableCell>
                    <TableCell className="py-2 text-right text-[14px] tabular-nums">
                      {formatMoneyBRL(item.subtotalCents)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Cliente
          </h2>
          <div className="flex flex-col gap-1 text-[14px] text-[var(--foreground)]">
            <p>{order.customer?.name ?? order.guestName ?? "—"}</p>
            <p className="text-[var(--muted-foreground)]">
              {order.customer?.email ?? order.guestEmail ?? "—"}
            </p>
            <p className="text-[var(--muted-foreground)]">
              {order.customer?.phone ?? order.guestPhone ?? "—"}
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Endereço de entrega
          </h2>
          {address ? (
            <div className="flex flex-col gap-1 text-[14px] text-[var(--foreground)]">
              <p>
                {address.street ?? "—"}
                {address.number ? `, ${address.number}` : ""}
                {address.complement ? ` — ${address.complement}` : ""}
              </p>
              <p className="text-[var(--muted-foreground)]">
                {address.neighborhood ?? "—"} · {address.city ?? "—"}/{address.state ?? "—"}
              </p>
              <p className="text-[var(--muted-foreground)]">{address.zipCode ?? "—"}</p>
            </div>
          ) : (
            <p className="text-[14px] text-[var(--muted-foreground)]">
              Endereço não informado
            </p>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Forma de pagamento
          </h2>
          {payment ? (
            <div className="flex flex-col gap-1 text-[14px] text-[var(--foreground)]">
              <p>{PAYMENT_METHOD_LABEL[payment.method] ?? payment.method}</p>
              <p className="text-[var(--muted-foreground)]">
                {PAYMENT_STATUS_LABEL[payment.status] ?? payment.status}
              </p>
            </div>
          ) : (
            <p className="text-[14px] text-[var(--muted-foreground)]">
              Nenhum pagamento registrado ainda
            </p>
          )}
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Status do pedido
        </h2>
        <OrderStatusForm
          orderId={order.id}
          currentStatus={order.status}
          currentTrackingCode={order.trackingCode}
        />
      </section>
    </div>
  );
}
