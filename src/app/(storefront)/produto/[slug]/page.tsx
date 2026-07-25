import { notFound } from "next/navigation";
import { getPdpData } from "@/server/storefront/product-detail";
import { Gallery } from "@/components/storefront/gallery";
import { PdpInteractive } from "@/components/storefront/pdp-cta";
import { RelatedProducts } from "@/components/storefront/related-products";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const data = await getPdpData(slug);
  if (!data) {
    notFound();
  }

  const { product, relatedProducts } = data;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-8 lg:px-8">
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[55%_45%] lg:gap-8">
        <Gallery images={product.images} title={product.title} />
        <div className="lg:sticky lg:top-20 lg:self-start">
          <PdpInteractive product={product} />
        </div>
      </div>

      {product.description && (
        <div
          className="text-base leading-[1.5] text-foreground"
          dangerouslySetInnerHTML={{ __html: product.description }}
        />
      )}

      <RelatedProducts products={relatedProducts} />
    </div>
  );
}
