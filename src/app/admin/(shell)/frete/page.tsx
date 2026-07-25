import Link from "next/link";
import { prisma } from "@/server/db/prisma";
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

export default async function FretePage() {
  const rules = await prisma.shippingRule.findMany({
    orderBy: { cepRangeStart: "asc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Frete
        </h1>
        <Button
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          render={<Link href="/admin/frete/novo">Nova regra de frete</Link>}
        />
      </div>

      {rules.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhuma regra de frete configurada
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Configure faixas de CEP para calcular o frete da loja.
          </p>
          <Button
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            render={<Link href="/admin/frete/novo">Criar regra de frete</Link>}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Região</TableHead>
                <TableHead>Faixa de CEP</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead>Prazo estimado</TableHead>
                <TableHead>Frete grátis acima de</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={rule.id} className="h-10 cursor-pointer hover:bg-[var(--muted)]">
                  <TableCell className="py-2">
                    <Link
                      href={`/admin/frete/${rule.id}`}
                      className="text-[14px] font-medium text-[var(--foreground)] hover:underline"
                    >
                      {rule.label}
                    </Link>
                  </TableCell>
                  <TableCell className="py-2 text-[14px] tabular-nums text-[var(--muted-foreground)]">
                    {rule.cepRangeStart}–{rule.cepRangeEnd}
                  </TableCell>
                  <TableCell className="py-2 text-right text-[14px] tabular-nums">
                    {formatMoneyBRL(rule.priceCents)}
                  </TableCell>
                  <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                    {rule.estimatedDays ? `${rule.estimatedDays} dias` : "—"}
                  </TableCell>
                  <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                    {rule.freeShippingThresholdCents
                      ? formatMoneyBRL(rule.freeShippingThresholdCents)
                      : "—"}
                  </TableCell>
                  <TableCell className="py-2">
                    <Badge variant={rule.isActive ? "default" : "secondary"}>
                      {rule.isActive ? "Ativo" : "Inativo"}
                    </Badge>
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
