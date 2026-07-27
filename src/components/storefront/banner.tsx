import Image from "next/image";
import Link from "next/link";
import type { BannerInput } from "@/lib/validations/banner";

export function Banner({ banner }: { banner: BannerInput | null }) {
  if (!banner) return null;

  const image = (
    <div className="relative aspect-[4/5] w-full overflow-hidden md:aspect-[21/9]">
      <Image
        src={banner.imageUrl}
        alt={banner.text || "Banner"}
        fill
        sizes="100vw"
        className="object-cover"
        priority
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      {banner.text && (
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-black/10 to-transparent p-6 md:p-10">
          <p className="text-[40px] lg:text-[56px] font-serif font-semibold leading-[1.05] text-white">
            {banner.text}
          </p>
        </div>
      )}
    </div>
  );

  if (banner.link) {
    return (
      <Link href={banner.link} className="block">
        {image}
      </Link>
    );
  }

  return <div>{image}</div>;
}
