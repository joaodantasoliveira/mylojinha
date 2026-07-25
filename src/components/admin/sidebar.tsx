"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Layers,
  ShoppingCart,
  Users,
  Ticket,
  Truck,
  Palette,
  Image as ImageIcon,
  Home,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";

function linkClass(isActive: boolean) {
  return cn(
    "flex items-center gap-2 rounded-md px-3 py-2 text-[14px] transition-colors",
    isActive
      ? "border-l-2 border-[var(--sidebar-primary)] bg-[var(--sidebar-accent)] font-semibold text-[var(--sidebar-primary)]"
      : "border-l-2 border-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]",
  );
}

function sectionLabelClass(isActive: boolean) {
  return cn(
    "flex items-center gap-2 px-3 py-1 text-[12px] font-semibold uppercase leading-[1.2]",
    isActive
      ? "text-[var(--sidebar-primary)]"
      : "text-[var(--sidebar-foreground)] opacity-70",
  );
}

export function Sidebar() {
  const pathname = usePathname();

  const categoriasActive = pathname?.startsWith("/admin/categorias") || pathname?.startsWith("/admin/colecoes");
  const aparenciaActive = pathname?.startsWith("/admin/aparencia") ?? false;

  return (
    <aside className="fixed inset-y-0 left-0 z-10 flex w-[240px] flex-col gap-1 border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] p-3">
      <div className="mb-2 px-3 py-2 text-[18px] font-semibold leading-[1.2] text-[var(--sidebar-foreground)]">
        Minha Loja
      </div>

      <nav className="flex flex-col gap-1">
        <Link href="/admin" className={linkClass(pathname === "/admin")}>
          <LayoutDashboard className="size-4 shrink-0" />
          <span>Dashboard</span>
        </Link>

        <Link href="/admin/produtos" className={linkClass(pathname === "/admin/produtos")}>
          <Package className="size-4 shrink-0" />
          <span>Produtos</span>
        </Link>

        <div className="flex flex-col gap-1">
          <div className={sectionLabelClass(categoriasActive)}>
            <FolderTree className="size-4 shrink-0" />
            <span>Categorias</span>
          </div>
          <div className="flex flex-col gap-1 pl-4">
            <Link href="/admin/categorias" className={linkClass(pathname === "/admin/categorias")}>
              <FolderTree className="size-4 shrink-0" />
              <span>Categorias</span>
            </Link>
            <Link href="/admin/colecoes" className={linkClass(pathname === "/admin/colecoes")}>
              <Layers className="size-4 shrink-0" />
              <span>Coleções</span>
            </Link>
          </div>
        </div>

        <Link href="/admin/pedidos" className={linkClass(pathname === "/admin/pedidos")}>
          <ShoppingCart className="size-4 shrink-0" />
          <span>Pedidos</span>
        </Link>

        <Link href="/admin/clientes" className={linkClass(pathname === "/admin/clientes")}>
          <Users className="size-4 shrink-0" />
          <span>Clientes</span>
        </Link>

        <Link href="/admin/cupons" className={linkClass(pathname === "/admin/cupons")}>
          <Ticket className="size-4 shrink-0" />
          <span>Cupons</span>
        </Link>

        <Link href="/admin/frete" className={linkClass(pathname === "/admin/frete")}>
          <Truck className="size-4 shrink-0" />
          <span>Frete</span>
        </Link>

        <div className="flex flex-col gap-1">
          <div className={sectionLabelClass(aparenciaActive)}>
            <Palette className="size-4 shrink-0" />
            <span>Aparência</span>
          </div>
          <div className="flex flex-col gap-1 pl-4">
            <Link href="/admin/aparencia/tema" className={linkClass(pathname === "/admin/aparencia/tema")}>
              <Palette className="size-4 shrink-0" />
              <span>Tema</span>
            </Link>
            <Link href="/admin/aparencia/banners" className={linkClass(pathname === "/admin/aparencia/banners")}>
              <ImageIcon className="size-4 shrink-0" />
              <span>Banners</span>
            </Link>
            <Link href="/admin/aparencia/home" className={linkClass(pathname === "/admin/aparencia/home")}>
              <Home className="size-4 shrink-0" />
              <span>Home</span>
            </Link>
          </div>
        </div>

        <Link href="/admin/pixels" className={linkClass(pathname === "/admin/pixels")}>
          <Target className="size-4 shrink-0" />
          <span>Pixels</span>
        </Link>
      </nav>
    </aside>
  );
}
