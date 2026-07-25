import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { Button } from "@/components/ui/button";

export default async function CategoriasPage() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { children: { orderBy: { name: "asc" } }, parent: true },
  });

  const topLevel = categories.filter((c) => c.parentId === null);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-semibold leading-[1.2] text-[var(--foreground)]">
          Categorias
        </h1>
        <Button
          className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
          render={<Link href="/admin/categorias/nova">Nova categoria</Link>}
        />
      </div>

      {categories.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[var(--border)] py-16 text-center">
          <h2 className="text-[18px] font-semibold leading-[1.2] text-[var(--foreground)]">
            Nenhuma categoria criada
          </h2>
          <p className="text-[14px] text-[var(--muted-foreground)]">
            Organize seus produtos em categorias e subcategorias.
          </p>
          <Button
            className="bg-[#2563eb] text-white hover:bg-[#2563eb]/90"
            render={<Link href="/admin/categorias/nova">Criar categoria</Link>}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <ul className="divide-y divide-[var(--border)]">
            {topLevel.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/admin/categorias/${category.id}`}
                  className="flex h-10 items-center px-4 text-[14px] font-medium text-[var(--foreground)] hover:bg-[var(--muted)] hover:underline"
                >
                  {category.name}
                </Link>
                {category.children.length > 0 && (
                  <ul className="divide-y divide-[var(--border)]">
                    {category.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={`/admin/categorias/${child.id}`}
                          className="flex h-10 items-center pl-10 pr-4 text-[14px] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:underline"
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
