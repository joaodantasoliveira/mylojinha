import Link from "next/link";
import { listProducts } from "@/server/products/list-products";
import { isLowStock } from "@/lib/stock";
import { formatMoneyBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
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
  draft: "Rascunho",
  active: "Ativo",
  archived: "Esgotado",
};

function StatusPill({ status }: { status: string }) {
  const variant =
    status === "active" ? "default" : status === "archived" ? "secondary" : "outline";
  return <Badge variant={variant}>{STATUS_LABEL[status] ?? status}</Badge>;
}

export default async function ProdutosPage() {
  const products = await listProducts();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Produtos
        </h1>
        <Button
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          render={<Link href="/admin/produtos/novo">Novo produto</Link>}
        />
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhum produto cadastrado ainda
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Cadastre seu primeiro produto para começar a vender.
          </p>
          <Button
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            render={<Link href="/admin/produtos/novo">Cadastrar produto</Link>}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Título</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Estoque baixo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const lowStockCount = product.variants.filter(isLowStock).length;
                return (
                  <TableRow
                    key={product.id}
                    className="h-10 cursor-pointer hover:bg-[var(--muted)]"
                  >
                    <TableCell className="py-2">
                      <Link
                        href={`/admin/produtos/${product.id}`}
                        className="text-[14px] font-medium text-[var(--foreground)] hover:underline"
                      >
                        {product.title}
                      </Link>
                    </TableCell>
                    <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                      {product.sku ?? "—"}
                    </TableCell>
                    <TableCell className="py-2 text-right text-[14px] tabular-nums">
                      {formatMoneyBRL(product.basePriceCents)}
                    </TableCell>
                    <TableCell className="py-2">
                      <StatusPill status={product.status} />
                    </TableCell>
                    <TableCell className="py-2">
                      {lowStockCount > 0 ? (
                        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">
                          {lowStockCount} estoque baixo
                        </Badge>
                      ) : (
                        <span className="text-[14px] text-[var(--muted-foreground)]">—</span>
                      )}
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
