import { notFound } from "next/navigation";
import { getPdpData } from "@/server/storefront/product-detail";
import { getActiveThemeComponents } from "@/server/theme/get-active-theme-components";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [data, theme] = await Promise.all([getPdpData(slug), getActiveThemeComponents()]);
  if (!data) {
    notFound();
  }

  const { product, relatedProducts } = data;

  return <theme.PdpLayout product={product} relatedProducts={relatedProducts} />;
}
