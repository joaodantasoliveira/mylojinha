import Image from "next/image";
import Link from "next/link";
import type { ThemeHomeHeroProps } from "../types";

const GRAIN_STYLE = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
};

const CTA_UNDERLINE_CLASS =
  "relative w-fit text-[13px] font-semibold leading-[1.3] text-[var(--color-cta)] after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-[var(--color-cta)] after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:hidden";

export function HomeHero({ banners, spotlightSection }: ThemeHomeHeroProps) {
  const banner = banners[0] ?? null;

  const bannerBlock = banner && (
    <div className="relative aspect-[4/5] w-full overflow-hidden md:aspect-[21/9]">
      <Image
        src={banner.imageUrl}
        alt={banner.text || "Banner"}
        fill
        sizes="100vw"
        className="object-cover"
        priority
      />
      <div className="pointer-events-none absolute inset-0 opacity-[0.03]" style={GRAIN_STYLE} />
      {banner.text && (
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-black/10 to-transparent p-6 md:p-10">
          <p className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-white">
            {banner.text}
          </p>
        </div>
      )}
    </div>
  );

  const spotlightProduct = spotlightSection?.products.find((p) => p.imageUrl != null);

  return (
    <>
      {bannerBlock &&
        (banner!.link ? (
          <Link href={banner!.link} className="block">
            {bannerBlock}
          </Link>
        ) : (
          <div>{bannerBlock}</div>
        ))}
      {spotlightSection && spotlightSection.products.length > 0 && spotlightProduct && (
        <section className="py-16">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 lg:flex-row lg:items-center lg:gap-8 lg:px-8">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg lg:aspect-[16/10] lg:w-3/5">
              <Image
                src={spotlightProduct.imageUrl as string}
                alt={spotlightProduct.title}
                fill
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 opacity-[0.03]" style={GRAIN_STYLE} />
            </div>
            <div className="flex flex-col gap-4 lg:w-2/5">
              <h2 className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-foreground">
                {spotlightSection.title}
              </h2>
              <p className="text-base leading-[1.5] text-muted-foreground">
                Peças selecionadas para você, com o cuidado que a moda pede.
              </p>
              <Link href="/" className={CTA_UNDERLINE_CLASS}>
                Ver coleção
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
