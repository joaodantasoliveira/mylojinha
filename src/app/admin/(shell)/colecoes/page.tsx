import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ColecoesPage() {
  const collections = await prisma.collection.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Coleções
        </h1>
        <Button
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          render={<Link href="/admin/colecoes/nova">Nova coleção</Link>}
        />
      </div>

      {collections.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhuma coleção criada
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Agrupe produtos em vitrines temáticas, como &apos;Ofertas da semana&apos;.
          </p>
          <Button
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            render={<Link href="/admin/colecoes/nova">Criar coleção</Link>}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Nome</TableHead>
                <TableHead className="text-right">Produtos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {collections.map((collection) => (
                <TableRow key={collection.id} className="h-10 hover:bg-[var(--muted)]">
                  <TableCell className="py-2">
                    <Link
                      href={`/admin/colecoes/${collection.id}`}
                      className="text-[14px] font-medium text-[var(--foreground)] hover:underline"
                    >
                      {collection.name}
                    </Link>
                  </TableCell>
                  <TableCell className="py-2 text-right text-[14px] tabular-nums">
                    {collection._count.products}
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
