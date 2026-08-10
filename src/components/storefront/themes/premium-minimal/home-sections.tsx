import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { ProductCard } from "./product-card";
import { ProductGrid } from "./product-grid";
import type { HomeSectionData } from "@/server/storefront/home";
import type { ThemeHomeSectionsProps } from "../types";

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between">
      <h2 className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-foreground">
        {title}
      </h2>
      <Link
        href="/"
        className="relative w-fit text-base leading-[1.5] text-[var(--color-cta)] after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-[var(--color-cta)] after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:hidden"
      >
        Ver todos
      </Link>
    </div>
  );
}

function CarouselRow({ products }: { products: HomeSectionData["products"] }) {
  return (
    <>
      <div className="flex snap-x gap-4 overflow-x-auto pb-2 lg:hidden">
        {products.map((product) => (
          <div key={product.id} className="w-[70%] shrink-0 snap-start sm:w-[45%] md:w-[30%] lg:w-[22%]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
      <div className="hidden lg:grid">
        <ProductGrid products={products} />
      </div>
    </>
  );
}

async function ProvaSocialStrip() {
  const rule = await prisma.shippingRule.findFirst({
    where: { isActive: true, freeShippingThresholdCents: { not: null } },
  });

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted p-6 text-center">
      {rule?.freeShippingThresholdCents != null && (
        <p className="text-[22px] font-serif font-semibold leading-[1.2] text-foreground">
          Frete grátis a partir de{" "}
          {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
            rule.freeShippingThresholdCents / 100,
          )}
        </p>
      )}
      <p className="text-base leading-[1.5] text-muted-foreground">Pagamento via Pix e cartão</p>
    </div>
  );
}

export function HomeSections({ sections }: ThemeHomeSectionsProps) {
  return (
    <div className="flex flex-col gap-12 py-8">
      {sections.map((section) => {
        if (section.type === "prova_social") {
          return (
            <section key={section.id}>
              <ProvaSocialStrip />
            </section>
          );
        }

        if (section.type === "carousel") {
          return (
            <section key={section.id}>
              <SectionHeader title={section.title} />
              <CarouselRow products={section.products} />
            </section>
          );
        }

        if (section.type === "destaque") {
          return (
            <section key={section.id} className="rounded-lg bg-muted p-6">
              <SectionHeader title={section.title} />
              <ProductGrid products={section.products} />
            </section>
          );
        }

        return (
          <section key={section.id}>
            <SectionHeader title={section.title} />
            <ProductGrid products={section.products} />
          </section>
        );
      })}
    </div>
  );
}
