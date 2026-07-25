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
      {banner.text && (
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-black/10 to-transparent p-6 md:p-10">
          <p className="text-[32px] font-semibold leading-[1.15] text-white">{banner.text}</p>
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
