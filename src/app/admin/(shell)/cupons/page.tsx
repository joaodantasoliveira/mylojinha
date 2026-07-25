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

function formatValue(type: string, value: number): string {
  if (type === "percent") return `${value}%`;
  if (type === "free_shipping") return "Frete grátis";
  return formatMoneyBRL(value);
}

function formatValidity(startsAt: Date | null, expiresAt: Date | null): string {
  if (!startsAt && !expiresAt) return "Sem validade";
  const fmt = (d: Date) => d.toLocaleDateString("pt-BR");
  if (startsAt && expiresAt) return `${fmt(startsAt)} – ${fmt(expiresAt)}`;
  if (startsAt) return `A partir de ${fmt(startsAt)}`;
  return `Até ${fmt(expiresAt as Date)}`;
}

export default async function CuponsPage() {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Cupons
        </h1>
        <Button
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          render={<Link href="/admin/cupons/novo">Novo cupom</Link>}
        />
      </div>

      {coupons.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhum cupom criado
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Crie um cupom de desconto para suas campanhas.
          </p>
          <Button
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            render={<Link href="/admin/cupons/novo">Criar cupom</Link>}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Código</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead>Usos</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map((coupon) => (
                <TableRow key={coupon.id} className="h-10 cursor-pointer hover:bg-[var(--muted)]">
                  <TableCell className="py-2">
                    <Link
                      href={`/admin/cupons/${coupon.id}`}
                      className="text-[14px] font-medium text-[var(--foreground)] hover:underline"
                    >
                      {coupon.code}
                    </Link>
                  </TableCell>
                  <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                    {coupon.type === "percent"
                      ? "Percentual"
                      : coupon.type === "fixed"
                        ? "Valor fixo"
                        : "Frete grátis"}
                  </TableCell>
                  <TableCell className="py-2 text-right text-[14px] tabular-nums">
                    {formatValue(coupon.type, coupon.value)}
                  </TableCell>
                  <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                    {formatValidity(coupon.startsAt, coupon.expiresAt)}
                  </TableCell>
                  <TableCell className="py-2 text-[14px] tabular-nums text-[var(--muted-foreground)]">
                    {coupon.usedCount}
                    {coupon.maxUses ? `/${coupon.maxUses}` : ""}
                  </TableCell>
                  <TableCell className="py-2">
                    <Badge variant={coupon.isActive ? "default" : "secondary"}>
                      {coupon.isActive ? "Ativo" : "Inativo"}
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
