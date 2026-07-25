import Link from "next/link";
import { listCustomers } from "@/server/customers/list-customers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ClientesPage() {
  const customers = await listCustomers();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Clientes
        </h1>
      </div>

      {customers.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhum cliente ainda
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Clientes aparecem aqui automaticamente após o primeiro pedido (mesmo como
            convidado).
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead className="text-right">Pedidos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id} className="h-10">
                  <TableCell className="py-2 text-[14px] font-medium text-[var(--foreground)]">
                    {customer.name ?? "—"}
                  </TableCell>
                  <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                    {customer.email}
                  </TableCell>
                  <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                    {customer.phone ?? "—"}
                  </TableCell>
                  <TableCell className="py-2 text-right text-[14px] tabular-nums">
                    <Link
                      href={`/admin/pedidos?customerId=${customer.id}`}
                      className="text-[var(--foreground)] hover:underline"
                    >
                      {customer._count.orders}
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
