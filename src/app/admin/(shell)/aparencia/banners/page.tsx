import Link from "next/link";
import Image from "next/image";
import { getBanners } from "@/server/theme/banners";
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
import type { BannerInput } from "@/lib/validations/banner";

function formatSchedule(startsAt?: Date | null, endsAt?: Date | null): string {
  if (!startsAt && !endsAt) return "Sem agendamento";
  const fmt = (d: Date) => new Date(d).toLocaleDateString("pt-BR");
  if (startsAt && endsAt) return `${fmt(startsAt)} – ${fmt(endsAt)}`;
  if (startsAt) return `A partir de ${fmt(startsAt)}`;
  return `Até ${fmt(endsAt as Date)}`;
}

function computeStatus(banner: BannerInput): { label: string; variant: "default" | "secondary" | "outline" } {
  const now = new Date();
  const startsAt = banner.startsAt ? new Date(banner.startsAt) : null;
  const endsAt = banner.endsAt ? new Date(banner.endsAt) : null;
  if (startsAt && startsAt > now) return { label: "Agendado", variant: "outline" };
  if (endsAt && endsAt < now) return { label: "Expirado", variant: "secondary" };
  return { label: "Ativo", variant: "default" };
}

export default async function BannersPage() {
  const banners = await getBanners();
  const sorted = [...banners].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Banners
        </h1>
        <Button
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          render={<Link href="/admin/aparencia/banners/novo">Novo banner</Link>}
        />
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhum banner criado
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Adicione um banner para a home ou páginas de categoria.
          </p>
          <Button
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            render={<Link href="/admin/aparencia/banners/novo">Criar banner</Link>}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-[var(--muted)]">
              <TableRow className="[&>th]:h-10 [&>th]:text-[12px] [&>th]:font-semibold">
                <TableHead>Imagem</TableHead>
                <TableHead>Texto</TableHead>
                <TableHead>Agendamento</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((banner) => {
                const status = computeStatus(banner);
                return (
                  <TableRow key={banner.id} className="h-10 cursor-pointer hover:bg-[var(--muted)]">
                    <TableCell className="py-2">
                      <Link href={`/admin/aparencia/banners/${banner.id}`}>
                        <Image
                          src={banner.imageUrl}
                          alt={banner.text || "Banner"}
                          width={64}
                          height={32}
                          className="h-8 w-16 rounded-md border border-[var(--border)] object-cover"
                          unoptimized
                        />
                      </Link>
                    </TableCell>
                    <TableCell className="py-2">
                      <Link
                        href={`/admin/aparencia/banners/${banner.id}`}
                        className="text-[14px] font-medium text-[var(--foreground)] hover:underline"
                      >
                        {banner.text || "(sem texto)"}
                      </Link>
                    </TableCell>
                    <TableCell className="py-2 text-[14px] text-[var(--muted-foreground)]">
                      {formatSchedule(banner.startsAt, banner.endsAt)}
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant={status.variant}>{status.label}</Badge>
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
